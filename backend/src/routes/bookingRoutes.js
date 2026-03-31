const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const paypal = require('@paypal/checkout-server-sdk');
const paypalClient = require('../config/paypalConfig');

// ADD NOTIFICATION HELPER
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

    console.log("PayPal Order Created:");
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

// UPDATED: Verify Stripe Payment - WITH NOTIFICATIONS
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

      //  SEND NOTIFICATIONS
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
      //  NOTIFY PAYMENT FAILURE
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

// UPDATED: Verify PayPal Payment - WITH NOTIFICATIONS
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

        // SEND NOTIFICATIONS (same as Stripe)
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

      //  NOTIFY PAYMENT FAILURE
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

// UPDATED: Cancel Booking - WITH NOTIFICATIONS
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
        tourist: { select: { name: true } },
        guide: { select: { name: true } }
      }
    });

    if (!booking) {
      return res.status(404).json({
        status: 'error',
        message: 'Booking not found'
      });
    }

    if (booking.touristId !== userId) {
      return res.status(403).json({
        status: 'error',
        message: 'Unauthorized'
      });
    }

    if (booking.status === 'CANCELLED') {
      return res.status(400).json({
        status: 'error',
        message: 'Booking already cancelled'
      });
    }

    // Check cancellation policy
    const startDate = new Date(booking.startDate);
    const now = new Date();
    const hoursUntilTour = (startDate - now) / (1000 * 60 * 60);

    if (hoursUntilTour < 24) {
      return res.status(400).json({
        status: 'error',
        message: 'Cancellation not allowed less than 24 hours before tour start'
      });
    }

    let refundAmount = 0;
    if (hoursUntilTour >= 48) {
      refundAmount = parseFloat(booking.totalAmount); // Full refund
    } else if (hoursUntilTour >= 24) {
      refundAmount = parseFloat(booking.totalAmount) * 0.5; // 50% refund
    }

    // Process refund based on payment method
    if (booking.payment && refundAmount > 0) {
      if (booking.payment.paymentMethod === 'stripe') {
        await stripe.refunds.create({
          payment_intent: booking.paymentIntentId,
          amount: Math.round(refundAmount * 100)
        });
      } else if (booking.payment.paymentMethod === 'paypal') {
        // PayPal refund
        const request = new paypal.payments.CapturesRefundRequest(
          booking.payment.stripeChargeId // This would be the capture ID
        );
        request.requestBody({
          amount: {
            value: refundAmount.toFixed(2),
            currency_code: 'USD'
          }
        });
        await paypalClient.client().execute(request);
      }
    }

    // Update booking
    const updatedBooking = await prisma.booking.update({
      where: { id: bookingId },
      data: {
        status: 'CANCELLED',
        cancellationReason: reason,
        cancelledAt: new Date(),
        refundAmount,
        refundStatus: refundAmount > 0 ? 'PROCESSING' : null,
        paymentStatus: refundAmount === parseFloat(booking.totalAmount) ? 'REFUNDED' : 'PARTIALLY_REFUNDED'
      }
    });

    // SEND CANCELLATION NOTIFICATIONS
    try {
      // Notify tourist
      await createNotification(
        booking.touristId,
        'BOOKING_CANCELLED',
        'Booking Cancelled',
        `Your booking for ${booking.tour.title} has been cancelled. Refund: $${refundAmount.toFixed(2)}`,
        `/tourist/bookings`,
        null,
        { bookingId, refundAmount }
      );

      // Notify guide
      await createNotification(
        booking.guideId,
        'BOOKING_CANCELLED',
        'Booking Cancelled',
        `${booking.tourist.name} cancelled their booking for ${booking.tour.title}`,
        `/guide/bookings`,
        booking.touristId,
        { bookingId }
      );
    } catch (notifError) {
      console.error('Notification error:', notifError);
    }

    res.json({
      status: 'success',
      message: `Booking cancelled. Refund: $${refundAmount.toFixed(2)}`,
      data: { booking: updatedBooking }
    });

  } catch (error) {
    console.error('Cancel booking error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to cancel booking'
    });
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
        },
        review: true,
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