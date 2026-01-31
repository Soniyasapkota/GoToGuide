const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { authenticateToken, authorizeRole } = require('../middleware/authMiddleware');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

const prisma = new PrismaClient();
const PLATFORM_FEE_PERCENTAGE = 15; // 15% platform fee

// Create Booking & Payment Intent
router.post('/create', authenticateToken, authorizeRole('TOURIST'), async (req, res) => {
  try {
    const { tourId, availabilityId, numberOfPeople, startDate, specialRequests } = req.body;
    const touristId = req.user.userId;

    // Validate inputs
    if (!tourId || !availabilityId || !numberOfPeople || !startDate) {
      return res.status(400).json({
        status: 'error',
        message: 'Missing required fields'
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

    // Check if tour is ongoing or past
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

    // Create Stripe Payment Intent
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(totalAmount * 100), // Convert to cents
      currency: 'usd',
      metadata: {
        tourId,
        touristId,
        guideId: tour.guideId,
        numberOfPeople: numberOfPeople.toString()
      }
    });

    // Create booking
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
        paymentIntentId: paymentIntent.id,
        status: 'PENDING',
        paymentStatus: 'PENDING'
      },
      include: {
        tour: true,
        tourist: { select: { id: true, name: true, email: true } },
        guide: { select: { id: true, name: true, email: true } }
      }
    });

    res.json({
      status: 'success',
      data: {
        booking,
        clientSecret: paymentIntent.client_secret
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

// Confirm Payment (Webhook or manual)
router.post('/confirm-payment', authenticateToken, async (req, res) => {
  try {
    const { bookingId, paymentIntentId } = req.body;

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId }
    });

    if (!booking) {
      return res.status(404).json({
        status: 'error',
        message: 'Booking not found'
      });
    }

    // Verify payment with Stripe
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

    if (paymentIntent.status === 'succeeded') {
      // Update booking and create payment record
      const [updatedBooking, payment] = await prisma.$transaction([
        prisma.booking.update({
          where: { id: bookingId },
          data: {
            status: 'CONFIRMED',
            paymentStatus: 'SUCCEEDED'
          }
        }),
        prisma.payment.create({
          data: {
            bookingId,
            amount: booking.totalAmount,
            stripePaymentIntentId: paymentIntentId,
            stripeChargeId: paymentIntent.charges.data[0]?.id,
            status: 'SUCCEEDED',
            paymentMethod: paymentIntent.payment_method_types[0]
          }
        }),
        // Record admin revenue
        prisma.adminRevenue.create({
          data: {
            bookingId,
            amount: booking.platformFee,
            source: 'platform_fee'
          }
        })
      ]);

      res.json({
        status: 'success',
        message: 'Payment confirmed',
        data: { booking: updatedBooking, payment }
      });
    } else {
      res.status(400).json({
        status: 'error',
        message: 'Payment not successful'
      });
    }

  } catch (error) {
    console.error('Confirm payment error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to confirm payment'
    });
  }
});

// Get My Bookings (Tourist)
router.get('/my-bookings', authenticateToken, authorizeRole('TOURIST'), async (req, res) => {
  try {
    const bookings = await prisma.booking.findMany({
      where: { touristId: req.user.userId },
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
router.get('/guide-bookings', authenticateToken, authorizeRole('GUIDE'), async (req, res) => {
  try {
    const bookings = await prisma.booking.findMany({
      where: { guideId: req.user.userId },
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

// Cancel Booking
router.post('/:bookingId/cancel', authenticateToken, async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { reason } = req.body;
    const userId = req.user.userId;

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: { payment: true }
    });

    if (!booking) {
      return res.status(404).json({
        status: 'error',
        message: 'Booking not found'
      });
    }

    // Only tourist can cancel their booking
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

    // Check cancellation policy (2 days before = full refund, 1 day before = 50%)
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

    // Process refund with Stripe
    if (booking.payment && refundAmount > 0) {
      await stripe.refunds.create({
        payment_intent: booking.paymentIntentId,
        amount: Math.round(refundAmount * 100)
      });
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

module.exports = router;