const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const axios = require('axios');
const { createNotification } = require('../helpers/notificationHelper');

const prisma = new PrismaClient();

const KHALTI_SECRET_KEY = process.env.KHALTI_SECRET_KEY;
const KHALTI_BASE_URL = process.env.NODE_ENV === 'production'
  ? 'https://khalti.com/api/v2'
  : 'https://dev.khalti.com/api/v2';

// ── USD → NPR exchange rate ───────────────────────────────────────────────────
// We fetch a live rate and cache it for 1 hour to avoid hammering the API.
// Falls back to a hardcoded safe rate if the fetch fails.
const FALLBACK_USD_TO_NPR = 135;
const RATE_CACHE_TTL_MS   = 60 * 60 * 1000; // 1 hour

let rateCache = { rate: FALLBACK_USD_TO_NPR, fetchedAt: 0 };

async function getUsdToNprRate() {
  const now = Date.now();
  if (now - rateCache.fetchedAt < RATE_CACHE_TTL_MS) {
    return rateCache.rate;
  }

  try {
    // exchangerate-api.com free tier — no API key needed for this endpoint
    const response = await axios.get(
      'https://open.er-api.com/v6/latest/USD',
      { timeout: 5000 }
    );
    const rate = response.data?.rates?.NPR;
    if (rate && typeof rate === 'number' && rate > 0) {
      rateCache = { rate, fetchedAt: now };
      console.log(`[Khalti] USD→NPR rate updated: ${rate}`);
      return rate;
    }
    throw new Error('NPR rate missing from response');
  } catch (err) {
    console.warn(`[Khalti] Could not fetch live USD→NPR rate (${err.message}). Using fallback: ${FALLBACK_USD_TO_NPR}`);
    return rateCache.rate; // return last known good rate, or fallback on first failure
  }
}

// Initiate Khalti Payment
// Called after booking is created; returns a payment_url to redirect the user to
router.post('/initiate', authenticate, async (req, res) => {
  try {
    const { bookingId } = req.body;

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        tour: true,
        tourist: { select: { id: true, name: true, email: true, phone: true } }
      }
    });

    if (!booking) {
      return res.status(404).json({ status: 'error', message: 'Booking not found' });
    }

    if (booking.touristId !== req.user.id) {
      return res.status(403).json({ status: 'error', message: 'Unauthorized' });
    }

    if (booking.status !== 'PENDING' || booking.paymentStatus !== 'PENDING') {
      return res.status(400).json({ status: 'error', message: 'Booking is not in a payable state' });
    }

    // ── Convert USD → NPR → paisa ─────────────────────────────────────────
    const usdToNpr       = await getUsdToNprRate();
    const totalUsd       = parseFloat(booking.totalAmount);
    const totalNpr       = totalUsd * usdToNpr;
    const amountInPaisa  = Math.round(totalNpr * 100);           // 1 NPR = 100 paisa

    const pricePerPersonNpr   = parseFloat(booking.pricePerPerson) * usdToNpr;
    const unitPriceInPaisa    = Math.round(pricePerPersonNpr * 100);

    console.log(
      `[Khalti] Booking ${booking.bookingReference}: ` +
      `$${totalUsd} USD × ${usdToNpr} = Rs.${totalNpr.toFixed(2)} NPR = ${amountInPaisa} paisa`
    );

    if (amountInPaisa < 1000) {
      return res.status(400).json({
        status: 'error',
        message: `Amount too low for Khalti (Rs.${totalNpr.toFixed(2)} NPR). Minimum is Rs.10.`
      });
    }

    const returnUrl  = `${process.env.FRONTEND_URL}/payment/khalti/callback`;
    const websiteUrl = process.env.FRONTEND_URL;

    const payload = {
      return_url: returnUrl,
      website_url: websiteUrl,
      amount: amountInPaisa,
      purchase_order_id: booking.bookingReference,
      purchase_order_name: booking.tour.title,
      customer_info: {
        name: booking.tourist.name,
        email: booking.tourist.email,
        phone: booking.tourist.phone || '9800000000'
      },
      amount_breakdown: [
        {
          label: `Tour price ($${totalUsd.toFixed(2)} USD @ ${usdToNpr.toFixed(2)} NPR/USD)`,
          amount: amountInPaisa
        }
      ],
      product_details: [
        {
          identity: booking.id,
          name: booking.tour.title,
          total_price: amountInPaisa,
          quantity: booking.numberOfPeople,
          unit_price: unitPriceInPaisa
        }
      ],
      merchant_extra: booking.id  // used to look up bookingId on callback
    };

    const khaltiResponse = await axios.post(
      `${KHALTI_BASE_URL}/epayment/initiate/`,
      payload,
      {
        headers: {
          Authorization: `Key ${KHALTI_SECRET_KEY}`,
          'Content-Type': 'application/json'
        }
      }
    );

    const { pidx, payment_url, expires_at } = khaltiResponse.data;

    // Save pidx on the booking so we can look it up on callback
    await prisma.booking.update({
      where: { id: bookingId },
      data: { paymentIntentId: pidx }
    });

    return res.json({
      status: 'success',
      data: {
        pidx,
        payment_url,
        expires_at,
        amountUsd: totalUsd,
        amountNpr: parseFloat(totalNpr.toFixed(2)),
        exchangeRate: parseFloat(usdToNpr.toFixed(2))
      }
    });

  } catch (error) {
    console.error('Khalti initiate error:', error?.response?.data || error.message);
    return res.status(500).json({
      status: 'error',
      message: error?.response?.data?.detail || 'Failed to initiate Khalti payment'
    });
  }
});

// Verify / Lookup Khalti Payment
// Called after the user is redirected back from Khalti's portal
router.post('/verify', authenticate, async (req, res) => {
  try {
    const { pidx, purchase_order_id, status: callbackStatus } = req.body;

    // callbackStatus comes from the query params Khalti appends to return_url
    // We validate server-side via lookup regardless
    if (!pidx) {
      return res.status(400).json({ status: 'error', message: 'Missing pidx' });
    }

    // Lookup payment status from Khalti
    const lookupResponse = await axios.post(
      `${KHALTI_BASE_URL}/epayment/lookup/`,
      { pidx },
      {
        headers: {
          Authorization: `Key ${KHALTI_SECRET_KEY}`,
          'Content-Type': 'application/json'
        }
      }
    );

    const lookup = lookupResponse.data;
    // lookup.status: 'Completed' | 'Pending' | 'Refunded' | 'Expired' | 'User canceled' | 'Initiated'

    // Find booking by pidx (stored as paymentIntentId) or purchase_order_id (bookingReference)
    const booking = await prisma.booking.findFirst({
      where: {
        OR: [
          { paymentIntentId: pidx },
          { bookingReference: purchase_order_id }
        ]
      },
      include: {
        tour: true,
        tourist: { select: { id: true, name: true, email: true } },
        guide: { select: { id: true, name: true, email: true } }
      }
    });

    if (!booking) {
      return res.status(404).json({ status: 'error', message: 'Booking not found' });
    }

    // Security: make sure this user owns the booking
    if (booking.touristId !== req.user.id) {
      return res.status(403).json({ status: 'error', message: 'Unauthorized' });
    }

    if (lookup.status === 'Completed') {
      // Check if adminRevenue already exists (no unique constraint on bookingId)
      const existingRevenue = await prisma.adminRevenue.findFirst({
        where: { bookingId: booking.id }
      });

      // Run booking + payment in transaction (payment has unique bookingId so upsert works)
      const [updatedBooking, payment] = await prisma.$transaction([
        prisma.booking.update({
          where: { id: booking.id },
          data: {
            status: 'CONFIRMED',
            paymentStatus: 'SUCCEEDED'
          },
          include: {
            tour: true,
            tourist: { select: { id: true, name: true, email: true } },
            guide: { select: { id: true, name: true, email: true } }
          }
        }),
        prisma.payment.upsert({
          where: { bookingId: booking.id },
          create: {
            bookingId: booking.id,
            amount: booking.totalAmount,
            stripePaymentIntentId: pidx,
            stripeChargeId: lookup.transaction_id || null,
            status: 'SUCCEEDED',
            paymentMethod: 'khalti'
          },
          update: {
            stripePaymentIntentId: pidx,
            stripeChargeId: lookup.transaction_id || null,
            status: 'SUCCEEDED'
          }
        })
      ]);

      // Only create adminRevenue if it doesn't already exist
      if (!existingRevenue) {
        await prisma.adminRevenue.create({
          data: {
            bookingId: booking.id,
            amount: booking.platformFee,
            source: 'platform_fee'
          }
        });
      }

      // ── Send notifications (same as PayPal/Stripe) ─────────────────────────
      try {
        // Notify tourist — payment success
        await createNotification(
          updatedBooking.touristId,
          'PAYMENT_SUCCESS',
          'Payment Successful! 🎉',
          `Your Khalti payment of Rs. ${Math.round(parseFloat(booking.totalAmount) * 135)} for "${updatedBooking.tour.title}" was successful.`,
          `/tourist/bookings`,
          null,
          { bookingId: booking.id, amount: parseFloat(booking.totalAmount) }
        );

        // Notify tourist — booking confirmed
        await createNotification(
          updatedBooking.touristId,
          'BOOKING_CONFIRMED',
          'Booking Confirmed! ✅',
          `Your booking for "${updatedBooking.tour.title}" is confirmed. Get ready for an amazing trip!`,
          `/tourist/bookings`,
          updatedBooking.guideId,
          { bookingId: booking.id, tourTitle: updatedBooking.tour.title }
        );

        // Notify guide — new booking received
        await createNotification(
          updatedBooking.guideId,
          'BOOKING_CONFIRMED',
          'New Booking Received! 🧭',
          `${updatedBooking.tourist.name} booked your tour: "${updatedBooking.tour.title}"`,
          `/guide/bookings`,
          updatedBooking.touristId,
          { bookingId: booking.id, tourTitle: updatedBooking.tour.title }
        );

        // Notify guide — payment received
        await createNotification(
          updatedBooking.guideId,
          'PAYMENT_SUCCESS',
          'Payment Received! 💰',
          `Payment of $${parseFloat(booking.guideEarnings).toFixed(2)} received for "${updatedBooking.tour.title}"`,
          `/guide/earnings`,
          null,
          { bookingId: booking.id, amount: parseFloat(booking.guideEarnings) }
        );
      } catch (notifError) {
        console.error('[Khalti] Notification error:', notifError);
        // Don't fail the response if notifications fail
      }

      return res.json({
        status: 'success',
        message: 'Payment verified successfully',
        data: { booking: updatedBooking, payment, lookup }
      });

    } else if (['Expired', 'User canceled', 'Pending'].includes(lookup.status)) {
      // Mark as failed / cancelled only if still pending
      if (booking.paymentStatus === 'PENDING') {
        await prisma.booking.update({
          where: { id: booking.id },
          data: {
            status: lookup.status === 'Pending' ? 'PENDING' : 'CANCELLED',
            paymentStatus: 'FAILED'
          }
        });
      }

      // Notify tourist of failure/cancellation
      if (lookup.status !== 'Pending') {
        try {
          await createNotification(
            booking.touristId,
            'PAYMENT_FAILED',
            'Payment Failed',
            `Your Khalti payment for "${booking.tour.title}" was ${lookup.status === 'User canceled' ? 'cancelled' : 'not completed'}. Please try again.`,
            `/tourist/bookings`,
            null,
            { bookingId: booking.id }
          );
        } catch (notifError) {
          console.error('[Khalti] Failure notification error:', notifError);
        }
      }

      return res.status(400).json({
        status: 'error',
        message: `Payment ${lookup.status.toLowerCase()}`,
        data: { lookup }
      });

    } else {
      return res.status(400).json({
        status: 'error',
        message: `Unexpected payment status: ${lookup.status}`,
        data: { lookup }
      });
    }

  } catch (error) {
    console.error('Khalti verify error:', error?.response?.data || error.message);
    return res.status(500).json({
      status: 'error',
      message: error?.response?.data?.detail || 'Failed to verify Khalti payment'
    });
  }
});

module.exports = router;