const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const paypal = require('@paypal/checkout-server-sdk');
const paypalClient = require('../config/paypalConfig');

// ✅ ADD NOTIFICATION HELPER
const { createNotification } = require('../helpers/notificationHelper');

const prisma = new PrismaClient();
const PLATFORM_FEE_PERCENTAGE = 15;

// Create Booking (Supports both PayPal and Stripe)
router.post('/create', authenticate, authorizeRoles('TOURIST'), async (req, res) => {
  try {
    const { tourId, availabilityId, numberOfPeople, startDate, specialRequests, paymentMethod } = req.body;
    const touristId = req.user.id;

    // Validate inputs
    if (!tourId || !availabilityId || !numberOfPeople || !startDate || !paymentMethod) {
      return res.status(400).json({
        status: 'error',
        message: 'Missing required fields'
      });
    }

    if (!['paypal', 'stripe'].includes(paymentMethod)) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid payment method. Choose "paypal" or "stripe"'
      });
    }

    // Get tour and availability
    const tour = await prisma.tour.findUnique({
      where: { id: tourId },
      include: { guide: true }
    });

    if (!tour || tour.verificationStatus !== 'APPROVED') {
      return res.status(404).json({
        status: 'error',
        message: 'Tour not found or not available'
      });
    }

    const availability = await prisma.tourAvailability.findUnique({
      where: { id: availabilityId },
      include: { bookings: true }
    });

    if (!availability) {
      return res.status(404).json({
        status: 'error',
        message: 'Availability slot not found'
      });
    }

    // Check if booking date is at least 2 days in advance
    const bookingDate = new Date(startDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const twoDaysFromNow = new Date(today);
    twoDaysFromNow.setDate(twoDaysFromNow.getDate() + 2);

    if (bookingDate < twoDaysFromNow) {
      return res.status(400).json({
        status: 'error',
        message: 'Bookings must be made at least 2 days in advance'
      });
    }

    // Check if tour is ongoing
    const availabilityStart = new Date(availability.startDate);
    const availabilityEnd = new Date(availability.endDate);
    if (today >= availabilityStart && today <= availabilityEnd) {
      return res.status(400).json({
        status: 'error',
        message: 'Cannot book an ongoing tour'
      });
    }

    // Check availability
    const confirmedBookings = availability.bookings.filter(
      b => b.status !== 'CANCELLED'
    );
    const totalBooked = confirmedBookings.reduce((sum, b) => sum + b.numberOfPeople, 0);
    
    if (totalBooked + numberOfPeople > availability.maxBookings) {
      return res.status(400).json({
        status: 'error',
        message: `Only ${availability.maxBookings - totalBooked} spots available`
      });
    }

    if (numberOfPeople > tour.maxGroupSize) {
      return res.status(400).json({
        status: 'error',
        message: `Maximum group size is ${tour.maxGroupSize}`
      });
    }

    // Calculate pricing
    const pricePerPerson = parseFloat(tour.price);
    const totalAmount = pricePerPerson * numberOfPeople;
    const platformFee = totalAmount * (PLATFORM_FEE_PERCENTAGE / 100);
    const guideEarnings = totalAmount - platformFee;

    // Create booking first
    const booking = await prisma.booking.create({
      data: {
        tourId,
        touristId,
        guideId: tour.guideId,
        availabilityId,
        startDate: availability.startDate,
        endDate: availability.endDate,
        numberOfPeople,
        pricePerPerson,
        totalAmount,
        platformFee,
        guideEarnings,
        specialRequests,
        status: 'PENDING',
        paymentStatus: 'PENDING'
      },
      include: {
        tour: true,
        tourist: { select: { id: true, name: true, email: true } },
        guide: { select: { id: true, name: true, email: true } }
      }
    });

    // Prepare payment data based on method
    let paymentData = {};

    if (paymentMethod === 'stripe') {
      // Create Stripe Payment Intent
      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(totalAmount * 100), // Convert to cents
        currency: 'usd',
        metadata: {
          bookingId: booking.id,
          tourId,
          touristId,
          guideId: tour.guideId,
          numberOfPeople: numberOfPeople.toString()
        }
      });

      await prisma.booking.update({
        where: { id: booking.id },
        data: { paymentIntentId: paymentIntent.id }
      });

      paymentData = {
        method: 'stripe',
        clientSecret: paymentIntent.client_secret
      };

    } else if (paymentMethod === 'paypal') {
      // Don't create PayPal order here - it will be created by the frontend
      paymentData = {
        method: 'paypal'
      };
    }

    res.json({
      status: 'success',
      data: {
        booking,
        payment: paymentData
      }
    });

  } catch (error) {
    console.error('Create booking error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to create booking'
    });
  }
});

router.post('/create-paypal-order', authenticate, async (req, res) => {
  try {
    const { bookingId } = req.body;
    
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: { tour: true }
    });

    if (!booking) {
      return res.status(404).json({
        status: 'error',
        message: 'Booking not found'
      });
    }

    if (booking.touristId !== req.user.id) {
      return res.status(403).json({
        status: 'error',
        message: 'Unauthorized'
      });
    }

    // Create PayPal Order
    const request = new paypal.orders.OrdersCreateRequest();
    request.prefer("return=representation");
    request.requestBody({
      intent: 'CAPTURE',
      purchase_units: [{
        reference_id: booking.bookingReference,
        description: booking.tour.title,
        amount: {
          currency_code: 'USD',
          value: parseFloat(booking.totalAmount).toFixed(2)
        }
      }]
    });

    const order = await paypalClient.client().execute(request);

    console.log("✅ PayPal Order Created:");
    console.log(JSON.stringify(order.result, null, 2));

    // Update booking with PayPal order ID
    await prisma.booking.update({
      where: { id: bookingId },
      data: { paymentIntentId: order.result.id }
    });

    res.json({
      status: 'success',
      data: { orderId: order.result.id }
    });

  } catch (error) {
    console.error('Create PayPal order error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to create PayPal order',
      error: error.message
    });
  }
});

// ✅ UPDATED: Verify Stripe Payment - WITH NOTIFICATIONS
router.post('/verify-stripe-payment', authenticate, async (req, res) => {
  try {
    const { bookingId, paymentIntentId } = req.body;

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        tour: true,
        tourist: { select: { id: true, name: true, email: true } },
        guide: { select: { id: true, name: true, email: true } }
      }
    });

    if (!booking) {
      return res.status(404).json({
        status: 'error',
        message: 'Booking not found'
      });
    }

    // Verify payment with Stripe
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId, {
      expand: ['charges']
    });

    if (paymentIntent.status === 'succeeded') {
      const [updatedBooking, payment, revenue] = await prisma.$transaction([
        prisma.booking.update({
          where: { id: bookingId },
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
        prisma.payment.create({
          data: {
            bookingId,
            amount: booking.totalAmount,
            stripePaymentIntentId: paymentIntentId,
            stripeChargeId: paymentIntent.charges?.data?.[0]?.id || null,
            status: 'SUCCEEDED',
            paymentMethod: 'stripe'
          }
        }),
        prisma.adminRevenue.create({
          data: {
            bookingId,
            amount: booking.platformFee,
            source: 'platform_fee'
          }
        })
      ]);

      // ✅ SEND NOTIFICATIONS
      try {
        // Notify tourist - payment success
        await createNotification(
          updatedBooking.touristId,
          'PAYMENT_SUCCESS',
          'Payment Successful!',
          `Your payment of $${booking.totalAmount.toFixed(2)} for ${updatedBooking.tour.title} was successful`,
          `/tourist/bookings`,
          null,
          { bookingId, amount: parseFloat(booking.totalAmount) }
        );

        // Notify tourist - booking confirmed
        await createNotification(
          updatedBooking.touristId,
          'BOOKING_CONFIRMED',
          'Booking Confirmed!',
          `Your booking for ${updatedBooking.tour.title} is confirmed`,
          `/tourist/bookings`,
          updatedBooking.guideId,
          { bookingId, tourTitle: updatedBooking.tour.title }
        );

        // Notify guide - new booking
        await createNotification(
          updatedBooking.guideId,
          'BOOKING_CONFIRMED',
          'New Booking Received!',
          `${updatedBooking.tourist.name} booked your tour: ${updatedBooking.tour.title}`,
          `/guide/bookings`,
          updatedBooking.touristId,
          { bookingId, tourTitle: updatedBooking.tour.title }
        );

        // Notify guide - payment received
        await createNotification(
          updatedBooking.guideId,
          'PAYMENT_SUCCESS',
          'Payment Received!',
          `Payment of $${booking.guideEarnings.toFixed(2)} received for ${updatedBooking.tour.title}`,
          `/guide/earnings`,
          null,
          { bookingId, amount: parseFloat(booking.guideEarnings) }
        );
      } catch (notifError) {
        console.error('Notification error:', notifError);
        // Don't fail payment if notification fails
      }

      res.json({
        status: 'success',
        message: 'Payment confirmed',
        data: { booking: updatedBooking, payment }
      });
    } else {
      // ✅ NOTIFY PAYMENT FAILURE
      try {
        await createNotification(
          booking.touristId,
          'PAYMENT_FAILED',
          'Payment Failed',
          `Your payment for ${booking.tour.title} failed. Please try again.`,
          `/tourist/bookings`,
          null,
          { bookingId }
        );
      } catch (notifError) {
        console.error('Notification error:', notifError);
      }

      res.status(400).json({
        status: 'error',
        message: 'Payment not successful'
      });
    }

  } catch (error) {
    console.error('Verify Stripe payment error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to verify payment',
      error: error.message
    });
  }
});

// ✅ UPDATED: Verify PayPal Payment - WITH NOTIFICATIONS
router.post('/verify-paypal-payment', authenticate, async (req, res) => {
  try {
    const { orderId, bookingReference } = req.body;

    if (!orderId || !bookingReference) {
      return res.status(400).json({
        status: 'error',
        message: 'Missing payment verification details'
      });
    }

    const booking = await prisma.booking.findUnique({
      where: { bookingReference },
      include: {
        tour: true,
        tourist: { select: { id: true, name: true, email: true } },
        guide: { select: { id: true, name: true, email: true } }
      }
    });

    if (!booking) {
      return res.status(404).json({
        status: 'error',
        message: 'Booking not found'
      });
    }

    try {
      // Capture the PayPal order
      const request = new paypal.orders.OrdersCaptureRequest(orderId);
      request.requestBody({});
      
      const capture = await paypalClient.client().execute(request);

      if (capture.result.status === 'COMPLETED') {
        const [updatedBooking, payment, revenue] = await prisma.$transaction([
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
          prisma.payment.create({
            data: {
              bookingId: booking.id,
              amount: booking.totalAmount,
              stripePaymentIntentId: orderId,
              status: 'SUCCEEDED',
              paymentMethod: 'paypal'
            }
          }),
          prisma.adminRevenue.create({
            data: {
              bookingId: booking.id,
              amount: booking.platformFee,
              source: 'platform_fee'
            }
          })
        ]);

        // ✅ SEND NOTIFICATIONS (same as Stripe)
        try {
          // Notify tourist - payment success
          await createNotification(
            updatedBooking.touristId,
            'PAYMENT_SUCCESS',
            'Payment Successful!',
            `Your payment of $${booking.totalAmount.toFixed(2)} for ${updatedBooking.tour.title} was successful`,
            `/tourist/bookings`,
            null,
            { bookingId: booking.id, amount: parseFloat(booking.totalAmount) }
          );

          // Notify tourist - booking confirmed
          await createNotification(
            updatedBooking.touristId,
            'BOOKING_CONFIRMED',
            'Booking Confirmed!',
            `Your booking for ${updatedBooking.tour.title} is confirmed`,
            `/tourist/bookings`,
            updatedBooking.guideId,
            { bookingId: booking.id, tourTitle: updatedBooking.tour.title }
          );

          // Notify guide - new booking
          await createNotification(
            updatedBooking.guideId,
            'BOOKING_CONFIRMED',
            'New Booking Received!',
            `${updatedBooking.tourist.name} booked your tour: ${updatedBooking.tour.title}`,
            `/guide/bookings`,
            updatedBooking.touristId,
            { bookingId: booking.id, tourTitle: updatedBooking.tour.title }
          );

          // Notify guide - payment received
          await createNotification(
            updatedBooking.guideId,
            'PAYMENT_SUCCESS',
            'Payment Received!',
            `Payment of $${booking.guideEarnings.toFixed(2)} received for ${updatedBooking.tour.title}`,
            `/guide/earnings`,
            null,
            { bookingId: booking.id, amount: parseFloat(booking.guideEarnings) }
          );
        } catch (notifError) {
          console.error('Notification error:', notifError);
        }

        res.json({
          status: 'success',
          message: 'Payment verified successfully',
          data: { booking: updatedBooking, payment }
        });
      } else {
        throw new Error('Payment capture failed');
      }

    } catch (verifyError) {
      console.error('PayPal verification error:', verifyError);
      
      await prisma.booking.update({
        where: { id: booking.id },
        data: {
          status: 'CANCELLED',
          paymentStatus: 'FAILED'
        }
      });

      // ✅ NOTIFY PAYMENT FAILURE
      try {
        await createNotification(
          booking.touristId,
          'PAYMENT_FAILED',
          'Payment Failed',
          `Your PayPal payment for ${booking.tour.title} failed. Please try again.`,
          `/tourist/bookings`,
          null,
          { bookingId: booking.id }
        );
      } catch (notifError) {
        console.error('Notification error:', notifError);
      }

      res.status(400).json({
        status: 'error',
        message: 'Payment verification failed'
      });
    }

  } catch (error) {
    console.error('Verify PayPal payment error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to verify payment'
    });
  }
});

// Delete/Cancel abandoned booking
router.delete('/:bookingId/abandon', authenticate, async (req, res) => {
  try {
    const { bookingId } = req.params;
    
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId }
    });

    if (!booking) {
      return res.status(404).json({ status: 'error', message: 'Booking not found' });
    }

    if (booking.touristId !== req.user.id) {
      return res.status(403).json({ status: 'error', message: 'Unauthorized' });
    }

    // Only allow deleting pending bookings with pending payment
    if (booking.status === 'PENDING' && booking.paymentStatus === 'PENDING') {
      await prisma.booking.delete({
        where: { id: bookingId }
      });

      res.json({ status: 'success', message: 'Booking cancelled' });
    } else {
      res.status(400).json({ status: 'error', message: 'Cannot delete this booking' });
    }

  } catch (error) {
    console.error('Delete booking error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to delete booking' });
  }
});

// ─── Cancellation policy helper ───────────────────────────────────────────────
// Tourist:
//   > 72h before  → 100% refund, no fine
//   48–72h before → 50% refund, 50% fine (guide 85% / admin 15% of fine)
//   < 48h before  → 0% refund, full fine (guide 85% / admin 15%)
//   tour started  → blocked
// Guide:
//   any time      → 100% refund to tourist + 10% of booking as fine on guide
// ──────────────────────────────────────────────────────────────────────────────

async function processGatewayRefund(booking, refundAmount) {
  if (!booking.payment || refundAmount <= 0) return;
  const method = booking.payment.paymentMethod;
  if (method === 'stripe') {
    await stripe.refunds.create({
      payment_intent: booking.paymentIntentId,
      amount: Math.round(refundAmount * 100)
    });
  } else if (method === 'paypal') {
    const req = new paypal.payments.CapturesRefundRequest(booking.payment.stripeChargeId);
    req.requestBody({ amount: { value: refundAmount.toFixed(2), currency_code: 'USD' } });
    await paypalClient.client().execute(req);
  }
  // Khalti refunds are manual via dashboard — just record it
}

router.post('/:bookingId/cancel', authenticate, async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { reason } = req.body;
    const userId = req.user.id;

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        payment: true,
        tour: true,
        tourist: { select: { id: true, name: true } },
        guide:   { select: { id: true, name: true } }
      }
    });

    if (!booking) return res.status(404).json({ status: 'error', message: 'Booking not found' });

    if (booking.status === 'CANCELLED') {
      return res.status(400).json({ status: 'error', message: 'Booking already cancelled' });
    }
    if (booking.status === 'COMPLETED') {
      return res.status(400).json({ status: 'error', message: 'Cannot cancel a completed booking' });
    }

    const isTourist = booking.touristId === userId;
    const isGuide   = booking.guideId   === userId;

    if (!isTourist && !isGuide) {
      return res.status(403).json({ status: 'error', message: 'Unauthorized' });
    }

    const totalAmount  = parseFloat(booking.totalAmount);
    const platformFee  = parseFloat(booking.platformFee);   // 15%
    const guideShare   = parseFloat(booking.guideEarnings); // 85%
    const now          = new Date();
    const startDate    = new Date(booking.startDate);
    const hoursUntil   = (startDate - now) / (1000 * 60 * 60);
    const hasPaid      = booking.paymentStatus === 'SUCCEEDED';

    let refundAmount      = 0;
    let fineAmount        = 0;         // amount withheld from tourist OR charged to guide
    let guideFineAmount   = 0;         // extra fine deducted from guide future earnings
    let paymentStatusUpd  = 'REFUNDED';
    let refundStatusUpd   = null;
    let cancellationMsg   = '';

    // ── GUIDE CANCELS ────────────────────────────────────────────────────────
    if (isGuide) {
      if (hoursUntil <= 0) {
        return res.status(400).json({ status: 'error', message: 'Tour has already started. Contact support.' });
      }

      refundAmount     = hasPaid ? totalAmount : 0;   // full refund to tourist
      guideFineAmount  = totalAmount * 0.10;           // 10% fine on guide
      paymentStatusUpd = hasPaid ? 'REFUNDED' : booking.paymentStatus;
      refundStatusUpd  = hasPaid ? 'PROCESSING' : null;
      cancellationMsg  = `Guide cancelled. ${hasPaid ? `Full refund of $${refundAmount.toFixed(2)} issued to tourist.` : ''} A 10% fine ($${guideFineAmount.toFixed(2)}) has been applied to the guide.`;

      if (hasPaid) await processGatewayRefund(booking, refundAmount);

      // Deduct fine from guide earnings as a negative adminRevenue entry
      await prisma.adminRevenue.create({
        data: {
          bookingId: booking.id,
          amount: -guideFineAmount,   // negative = guide penalty
          source: 'guide_cancellation_fine'
        }
      });

    // ── TOURIST CANCELS ──────────────────────────────────────────────────────
    } else {
      if (hoursUntil <= 0) {
        return res.status(400).json({
          status: 'error',
          message: 'Tour has already started. Cancellation is no longer allowed.'
        });
      }

      if (!hasPaid) {
        // Unpaid PENDING booking — just cancel, no refund logic needed
        refundAmount     = 0;
        paymentStatusUpd = booking.paymentStatus;
        cancellationMsg  = 'Booking cancelled.';
      } else if (hoursUntil > 72) {
        // > 72 hours → 100% refund
        refundAmount     = totalAmount;
        fineAmount       = 0;
        paymentStatusUpd = 'REFUNDED';
        refundStatusUpd  = 'PROCESSING';
        cancellationMsg  = `Full refund of $${refundAmount.toFixed(2)} has been processed.`;
        await processGatewayRefund(booking, refundAmount);

      } else if (hoursUntil > 48) {
        // 48–72 hours → 50% refund, 50% fine
        refundAmount     = totalAmount * 0.5;
        fineAmount       = totalAmount * 0.5;
        paymentStatusUpd = 'PARTIALLY_REFUNDED';
        refundStatusUpd  = 'PROCESSING';
        cancellationMsg  = `50% refund ($${refundAmount.toFixed(2)}) issued. $${fineAmount.toFixed(2)} cancellation fee applies (48–72h policy).`;
        await processGatewayRefund(booking, refundAmount);

        // Distribute the fine: guide gets 85%, admin keeps 15%
        const guideFineCut = fineAmount * 0.85;
        const adminFineCut = fineAmount * 0.15;
        await prisma.adminRevenue.create({
          data: { bookingId: booking.id, amount: adminFineCut, source: 'cancellation_fine' }
        });
        // Credit guide's share of fine (they already earned it)
        await prisma.booking.update({
          where: { id: bookingId },
          data: { guideEarnings: { increment: guideFineCut } }  // keep their fine portion
        });

      } else {
        // < 48 hours → 0% refund
        refundAmount     = 0;
        fineAmount       = totalAmount;
        paymentStatusUpd = 'PARTIALLY_REFUNDED';
        refundStatusUpd  = null;
        cancellationMsg  = `No refund applies (cancelled less than 48 hours before tour). $${fineAmount.toFixed(2)} cancellation fee charged.`;

        // Distribute full amount as fine
        const guideFineCut = fineAmount * 0.85;
        const adminFineCut = fineAmount * 0.15;
        await prisma.adminRevenue.create({
          data: { bookingId: booking.id, amount: adminFineCut, source: 'cancellation_fine' }
        });
        await prisma.booking.update({
          where: { id: bookingId },
          data: { guideEarnings: guideFineCut }
        });
      }
    }

    // ── UPDATE BOOKING ───────────────────────────────────────────────────────
    const updatedBooking = await prisma.booking.update({
      where: { id: bookingId },
      data: {
        status:             'CANCELLED',
        cancellationReason: reason || (isGuide ? 'Cancelled by guide' : 'Cancelled by tourist'),
        cancelledAt:        now,
        refundAmount,
        refundStatus:       refundStatusUpd,
        paymentStatus:      paymentStatusUpd
      }
    });

    // ── NOTIFICATIONS ────────────────────────────────────────────────────────
    try {
      if (isTourist) {
        await createNotification(
          booking.touristId, 'BOOKING_CANCELLED', 'Booking Cancelled',
          `Your booking for "${booking.tour.title}" was cancelled. ${cancellationMsg}`,
          '/tourist/bookings', null, { bookingId, refundAmount, fineAmount }
        );
        await createNotification(
          booking.guideId, 'BOOKING_CANCELLED', 'Booking Cancelled',
          `${booking.tourist.name} cancelled their booking for "${booking.tour.title}".`,
          '/guide/bookings', booking.touristId, { bookingId }
        );
      } else {
        await createNotification(
          booking.touristId, 'BOOKING_CANCELLED', 'Tour Cancelled by Guide',
          `Your guide cancelled "${booking.tour.title}". ${hasPaid ? `Full refund of $${refundAmount.toFixed(2)} is being processed.` : ''}`,
          '/tourist/bookings', booking.guideId, { bookingId, refundAmount }
        );
        await createNotification(
          booking.guideId, 'BOOKING_CANCELLED', 'Booking Cancelled',
          `You cancelled "${booking.tour.title}". A 10% fine of $${guideFineAmount.toFixed(2)} has been applied.`,
          '/guide/bookings', null, { bookingId, guideFineAmount }
        );
      }
    } catch (notifErr) {
      console.error('Notification error:', notifErr);
    }

    res.json({
      status: 'success',
      message: cancellationMsg,
      data: {
        booking: updatedBooking,
        refundAmount,
        fineAmount,
        guideFineAmount
      }
    });

  } catch (error) {
    console.error('Cancel booking error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to cancel booking' });
  }
});

// Get My Bookings (Tourist)
router.get('/my-bookings', authenticate, authorizeRoles('TOURIST'), async (req, res) => {
  try {
    const bookings = await prisma.booking.findMany({
      where: { touristId: req.user.id },
      include: {
        tour: {
          include: {
            guide: { select: { id: true, name: true, email: true, phone: true } }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      status: 'success',
      data: { bookings }
    });

  } catch (error) {
    console.error('Get bookings error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch bookings'
    });
  }
});

// Get Guide Bookings
router.get('/guide-bookings', authenticate, authorizeRoles('GUIDE'), async (req, res) => {
  try {
    const bookings = await prisma.booking.findMany({
      where: { guideId: req.user.id },
      include: {
        tour: true,
        tourist: { select: { id: true, name: true, email: true, phone: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      status: 'success',
      data: { bookings }
    });

  } catch (error) {
    console.error('Get guide bookings error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch bookings'
    });
  }
});

module.exports = router;