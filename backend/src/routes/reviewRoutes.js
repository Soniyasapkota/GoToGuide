const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const { createNotification } = require('../helpers/notificationHelper');

const prisma = new PrismaClient();

// POST /api/reviews - Create a review for a completed booking
router.post('/', authenticate, authorizeRoles('TOURIST'), async (req, res) => {
  try {
    const { bookingId, rating, comment } = req.body;
    const touristId = req.user.id;

    if (!bookingId || !rating) {
      return res.status(400).json({ status: 'error', message: 'bookingId and rating are required' });
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({ status: 'error', message: 'Rating must be between 1 and 5' });
    }

    // Fetch the booking with tour info
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: { tour: true, review: true }
    });

    if (!booking) {
      return res.status(404).json({ status: 'error', message: 'Booking not found' });
    }

    if (booking.touristId !== touristId) {
      return res.status(403).json({ status: 'error', message: 'Unauthorized' });
    }

    if (booking.status !== 'COMPLETED') {
      return res.status(400).json({ status: 'error', message: 'You can only review completed tours' });
    }

    if (booking.review) {
      return res.status(400).json({ status: 'error', message: 'You have already reviewed this booking' });
    }

    // Create the review
    const review = await prisma.review.create({
      data: {
        bookingId,
        tourId: booking.tourId,
        touristId,
        rating: parseInt(rating),
        comment: comment || null
      },
      include: {
        tourist: { select: { id: true, name: true, profileImage: true } },
        tour: { select: { id: true, title: true } }
      }
    });

    // Update tour's averageRating and reviewCount in Tour table
    const allReviews = await prisma.review.findMany({
      where: { tourId: booking.tourId },
      select: { rating: true }
    });

    const avgRating = allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length;

    await prisma.tour.update({
      where: { id: booking.tourId },
      data: {
        averageRating: parseFloat(avgRating.toFixed(2)),
        reviewCount: allReviews.length
      }
    });

    // Notify the guide
    try {
      await createNotification(
        booking.guideId,
        'NEW_MESSAGE', // reuse closest type
        'New Review Received!',
        `${req.user.name} left a ${rating}⭐ review for your tour: ${booking.tour.title}`,
        `/guide/bookings`,
        touristId,
        { bookingId, rating, tourId: booking.tourId }
      );
    } catch (notifErr) {
      console.error('Review notification error:', notifErr);
    }

    res.status(201).json({
      status: 'success',
      message: 'Review submitted successfully!',
      data: { review }
    });
  } catch (error) {
    console.error('Create review error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to submit review', error: error.message });
  }
});

// GET /api/reviews/tour/:tourId - Get all reviews for a tour
router.get('/tour/:tourId', async (req, res) => {
  try {
    const { tourId } = req.params;

    const reviews = await prisma.review.findMany({
      where: { tourId },
      include: {
        tourist: { select: { id: true, name: true, profileImage: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    const avgRating = reviews.length > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
      : 0;

    res.json({
      status: 'success',
      data: {
        reviews,
        averageRating: parseFloat(avgRating.toFixed(1)),
        totalReviews: reviews.length
      }
    });
  } catch (error) {
    console.error('Get tour reviews error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to fetch reviews', error: error.message });
  }
});

// GET /api/reviews/guide/:guideId - Get all reviews for a guide's tours
router.get('/guide/:guideId', async (req, res) => {
  try {
    const { guideId } = req.params;

    const reviews = await prisma.review.findMany({
      where: { tour: { guideId } },
      include: {
        tourist: { select: { id: true, name: true, profileImage: true } },
        tour: { select: { id: true, title: true, destination: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    const avgRating = reviews.length > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
      : 0;

    // Rating breakdown
    const breakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    reviews.forEach(r => { breakdown[r.rating] = (breakdown[r.rating] || 0) + 1; });

    res.json({
      status: 'success',
      data: {
        reviews,
        averageRating: parseFloat(avgRating.toFixed(1)),
        totalReviews: reviews.length,
        breakdown
      }
    });
  } catch (error) {
    console.error('Get guide reviews error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to fetch reviews', error: error.message });
  }
});

// GET /api/reviews/booking/:bookingId - Check if a booking has been reviewed
router.get('/booking/:bookingId', authenticate, async (req, res) => {
  try {
    const { bookingId } = req.params;

    const review = await prisma.review.findUnique({
      where: { bookingId },
      include: {
        tourist: { select: { id: true, name: true, profileImage: true } }
      }
    });

    res.json({
      status: 'success',
      data: { review, hasReview: !!review }
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: 'Failed to check review', error: error.message });
  }
});

module.exports = router;