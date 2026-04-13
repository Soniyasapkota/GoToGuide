const { prisma } = require('../config/database');
const { deleteFile } = require('../config/fileStorage');
const { notifyAllTourists } = require('../helpers/notificationHelper');

// @desc    Create a new tour
// @route   POST /api/tours
const createTour = async (req, res) => {
  try {
    const {
      title, description, destination, duration, price, maxGroupSize,
      difficulty, inclusions, exclusions, itinerary, mapData, images, availability, category
    } = req.body;

    if (!title || !description || !destination || !duration || !price || !maxGroupSize || !difficulty) {
      return res.status(400).json({ status: 'error', message: 'Please provide all required fields' });
    }

    const parsedInclusions   = typeof inclusions   === 'string' ? JSON.parse(inclusions)   : inclusions;
    const parsedExclusions   = typeof exclusions   === 'string' ? JSON.parse(exclusions)   : exclusions;
    const parsedItinerary    = typeof itinerary    === 'string' ? JSON.parse(itinerary)    : itinerary;
    const parsedMapData      = typeof mapData      === 'string' ? JSON.parse(mapData)      : mapData;
    const parsedImages       = typeof images       === 'string' ? JSON.parse(images)       : images;
    const parsedAvailability = typeof availability === 'string' ? JSON.parse(availability) : availability;

    const tour = await prisma.tour.create({
      data: {
        title, description, destination,
        duration: parseInt(duration),
        price: parseFloat(price),
        maxGroupSize: parseInt(maxGroupSize),
        difficulty,
        images: parsedImages || [],
        inclusions: parsedInclusions || [],
        exclusions: parsedExclusions || [],
        itinerary: parsedItinerary || {},
        mapData: parsedMapData || {},
        isVerified: false,
        verificationStatus: 'PENDING',
        isActive: true,
        guideId: req.user.id,
        category: category || 'OTHER',
        availability: {
          create: parsedAvailability.map(slot => ({
            startDate: new Date(slot.startDate),
            endDate: new Date(slot.endDate),
            maxBookings: parseInt(slot.maxBookings)
          }))
        }
      },
      include: {
        guide: { select: { id: true, name: true, email: true, phone: true, profileImage: true } },
        availability: true
      }
    });

    if (tour.availability && tour.availability.length > 0) {
      try {
        await notifyAllTourists(
          'NEW_TOUR', 'New Tour Available!',
          `${req.user.name} posted a new tour: ${title} in ${destination}`,
          `/tours/${tour.id}`, req.user.id,
          { tourId: tour.id, destination, price: parseFloat(price) }
        );
      } catch (notifError) {
        console.error('Notification error:', notifError);
      }
    }

    res.status(201).json({
      status: 'success',
      message: 'Tour created successfully! It will be visible after admin verification.',
      data: { tour }
    });
  } catch (error) {
    console.error('Create tour error:', error);
    res.status(500).json({ status: 'error', message: 'Error creating tour', error: error.message });
  }
};

// @desc    Get all tours (with filters + pagination)
// @route   GET /api/tours
// @access  Public
const getAllTours = async (req, res) => {
  try {
    const {
      destination, difficulty, minPrice, maxPrice, verified,
      guideId, search, category,
      page = 1, limit = 12
    } = req.query;

    const pageNum  = Math.max(1, parseInt(page));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit)));
    const skip     = (pageNum - 1) * limitNum;

    const whereClause = { isActive: true };

    if (req.user?.role !== 'ADMIN') {
      whereClause.isVerified = true;
      whereClause.verificationStatus = 'APPROVED';
    }
    if (destination) whereClause.destination = { contains: destination, mode: 'insensitive' };
    if (difficulty)  whereClause.difficulty  = difficulty;
    if (category)    whereClause.category    = category;
    if (verified !== undefined) whereClause.isVerified = verified === 'true';
    if (guideId)     whereClause.guideId     = guideId;
    if (minPrice || maxPrice) {
      whereClause.price = {};
      if (minPrice) whereClause.price.gte = parseFloat(minPrice);
      if (maxPrice) whereClause.price.lte = parseFloat(maxPrice);
    }
    if (search) {
      whereClause.OR = [
        { title:       { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { destination: { contains: search, mode: 'insensitive' } }
      ];
    }

    const [total, tours] = await Promise.all([
      prisma.tour.count({ where: whereClause }),
      prisma.tour.findMany({
        where: whereClause,
        include: {
          guide: { select: { id: true, name: true, email: true, phone: true, profileImage: true } },
          _count: { select: { bookings: true, reviews: true } }
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limitNum
      })
    ]);

    // Calculate average rating for each tour
    const toursWithRatings = await Promise.all(
      tours.map(async (tour) => {
        const reviews = await prisma.review.findMany({
          where: { tourId: tour.id },
          select: { rating: true }
        });
        const avgRating = reviews.length > 0
          ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
          : 0;
        return { ...tour, averageRating: parseFloat(avgRating.toFixed(1)), reviewCount: reviews.length };
      })
    );

    res.json({
      status: 'success',
      data: {
        tours: toursWithRatings,
        count: toursWithRatings.length,
        total,
        page: pageNum,
        totalPages: Math.ceil(total / limitNum),
        hasNextPage: pageNum < Math.ceil(total / limitNum),
        hasPrevPage: pageNum > 1
      }
    });
  } catch (error) {
    console.error('Get all tours error:', error);
    res.status(500).json({ status: 'error', message: 'Error fetching tours', error: error.message });
  }
};

// @desc    Get single tour by ID — includes real slot booking counts
// @route   GET /api/tours/:tourId
// @access  Public
const getTourById = async (req, res) => {
  try {
    const { tourId } = req.params;

    const tour = await prisma.tour.findUnique({
      where: { id: tourId },
      include: {
        guide: { select: { id: true, name: true, email: true, phone: true, profileImage: true } },
        reviews: {
          include: {
            tourist: { select: { id: true, name: true, profileImage: true } }
          },
          orderBy: { createdAt: 'desc' }
        },
        // ✅ FIX: include bookings per slot so we can compute real currentBookings
        availability: {
          include: {
            bookings: {
              // Only CONFIRMED bookings block spots — matches frontend spotsLeft() logic exactly.
              // PENDING/unpaid bookings are excluded so ghost-bookings don't block real customers.
              where: { status: 'CONFIRMED' },
              select: { numberOfPeople: true, status: true }
            }
          },
          orderBy: { startDate: 'asc' }
        },
        _count: { select: { bookings: true, reviews: true } }
      }
    });

    if (!tour) {
      return res.status(404).json({ status: 'error', message: 'Tour not found' });
    }

    if (!tour.isVerified && req.user?.id !== tour.guideId && req.user?.role !== 'ADMIN') {
      return res.status(403).json({ status: 'error', message: 'This tour is not yet verified' });
    }

    const avgRating = tour.reviews.length > 0
      ? tour.reviews.reduce((sum, r) => sum + r.rating, 0) / tour.reviews.length
      : 0;

    // ✅ Map availability to include currentBookings and spotsLeft per slot
    const availabilityWithCounts = tour.availability.map(slot => {
      const currentBookings = slot.bookings.reduce((sum, b) => sum + b.numberOfPeople, 0);
      const spotsLeft       = Math.max(0, slot.maxBookings - currentBookings);
      return {
        id:              slot.id,
        tourId:          slot.tourId,
        startDate:       slot.startDate,
        endDate:         slot.endDate,
        maxBookings:     slot.maxBookings,
        currentBookings,
        spotsLeft,
        isFull:          spotsLeft === 0,
        createdAt:       slot.createdAt,
        updatedAt:       slot.updatedAt
      };
    });

    res.json({
      status: 'success',
      data: {
        tour: {
          ...tour,
          availability: availabilityWithCounts,
          averageRating: parseFloat(avgRating.toFixed(1)),
          reviewCount: tour.reviews.length,         // from included reviews array
          totalBookings: tour._count?.bookings || 0 // total ever booked
        }
      }
    });
  } catch (error) {
    console.error('Get tour by ID error:', error);
    res.status(500).json({ status: 'error', message: 'Error fetching tour', error: error.message });
  }
};

// @desc    Get guide's own tours
// @route   GET /api/tours/my-tours
// @access  Private/Guide
const getMyTours = async (req, res) => {
  try {
    const tours = await prisma.tour.findMany({
      where: { guideId: req.user.id },
      include: {
        _count: { select: { bookings: true, reviews: true } },
        // Include slot counts for guide's own management view
        availability: {
          include: {
            bookings: {
              where: { status: { not: 'CANCELLED' } },
              select: { numberOfPeople: true }
            }
          },
          orderBy: { startDate: 'asc' }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    const toursWithRatings = await Promise.all(
      tours.map(async (tour) => {
        const reviews = await prisma.review.findMany({
          where: { tourId: tour.id },
          select: { rating: true }
        });
        const avgRating = reviews.length > 0
          ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
          : 0;

        const availabilityWithCounts = tour.availability.map(slot => {
          const currentBookings = slot.bookings.reduce((sum, b) => sum + b.numberOfPeople, 0);
          return {
            ...slot,
            currentBookings,
            spotsLeft: Math.max(0, slot.maxBookings - currentBookings),
            isFull: currentBookings >= slot.maxBookings
          };
        });

        return { ...tour, availability: availabilityWithCounts, averageRating: parseFloat(avgRating.toFixed(1)) };
      })
    );

    res.json({ status: 'success', data: { tours: toursWithRatings, count: toursWithRatings.length } });
  } catch (error) {
    console.error('Get my tours error:', error);
    res.status(500).json({ status: 'error', message: 'Error fetching tours', error: error.message });
  }
};

// Fields that require admin re-verification when changed
const MAJOR_FIELDS = ['title', 'description', 'destination', 'duration', 'price', 'maxGroupSize', 'difficulty', 'inclusions', 'exclusions', 'itinerary', 'mapData', 'images'];

// @desc    Update tour
// @route   PUT /api/tours/:tourId
// @access  Private/Guide (own tours only)
const updateTour = async (req, res) => {
  try {
    const { tourId } = req.params;
    const {
      title, description, destination, duration, price, maxGroupSize,
      difficulty, inclusions, exclusions, itinerary, mapData, images,
      isActive, availability, category
    } = req.body;

    const existingTour = await prisma.tour.findUnique({ where: { id: tourId } });
    if (!existingTour) return res.status(404).json({ status: 'error', message: 'Tour not found' });
    if (existingTour.guideId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ status: 'error', message: 'You are not authorized to update this tour' });
    }

    const hasMajorChanges = MAJOR_FIELDS.some(field => req.body[field] !== undefined);
    const availabilityOnly = !hasMajorChanges && availability !== undefined;

    // Server-side guard: guides cannot edit major tour details while active bookings exist.
    // This enforces the rule even if someone bypasses the frontend UI.
    if (hasMajorChanges && req.user.role !== 'ADMIN') {
      const activeBooking = await prisma.booking.findFirst({
        where: {
          tourId,
          status: { in: ['CONFIRMED', 'PENDING'] }
        }
      });
      if (activeBooking) {
        return res.status(403).json({
          status: 'error',
          message: 'Cannot edit tour details while confirmed or pending bookings exist. Only availability slots can be modified.'
        });
      }
    }

    const updateData = {
      ...(title       && { title }),
      ...(description && { description }),
      ...(destination && { destination }),
      ...(duration    && { duration: parseInt(duration) }),
      ...(price       && { price: parseFloat(price) }),
      ...(maxGroupSize && { maxGroupSize: parseInt(maxGroupSize) }),
      ...(difficulty  && { difficulty }),
      ...(category    && { category }),
      ...(isActive !== undefined && { isActive }),
    };

    if (inclusions) updateData.inclusions = typeof inclusions === 'string' ? JSON.parse(inclusions) : inclusions;
    if (exclusions) updateData.exclusions = typeof exclusions === 'string' ? JSON.parse(exclusions) : exclusions;
    if (itinerary)  updateData.itinerary  = typeof itinerary  === 'string' ? JSON.parse(itinerary)  : itinerary;
    if (mapData)    updateData.mapData    = typeof mapData    === 'string' ? JSON.parse(mapData)    : mapData;
    if (images)     updateData.images     = typeof images     === 'string' ? JSON.parse(images)     : images;

    if (existingTour.isVerified && req.user.role !== 'ADMIN' && hasMajorChanges) {
      updateData.isVerified = false;
      updateData.verificationStatus = 'PENDING';
    }

    if (availability) {
      const parsedAvailability = typeof availability === 'string' ? JSON.parse(availability) : availability;
      const newSlots       = parsedAvailability.filter(slot => !slot.id);
      const existingSlotIds = parsedAvailability.filter(slot => slot.id).map(slot => slot.id);
      const currentSlots   = await prisma.tourAvailability.findMany({ where: { tourId } });
      const slotsToDelete  = currentSlots
        .filter(s => !existingSlotIds.includes(s.id))
        .filter(s => new Date(s.startDate) > new Date());

      // Only delete slots that have no active (CONFIRMED or PENDING) bookings on them.
      // Silently skip protected slots so guides can't accidentally destroy booked slots.
      const safeToDelete = [];
      for (const slot of slotsToDelete) {
        const hasActiveBooking = await prisma.booking.findFirst({
          where: {
            availabilityId: slot.id,
            status: { in: ['CONFIRMED', 'PENDING'] }
          }
        });
        if (!hasActiveBooking) safeToDelete.push(slot);
      }

      if (safeToDelete.length > 0) {
        await prisma.tourAvailability.deleteMany({ where: { id: { in: safeToDelete.map(s => s.id) } } });
      }
      if (newSlots.length > 0) {
        updateData.availability = {
          create: newSlots.map(slot => ({
            startDate: new Date(slot.startDate),
            endDate: new Date(slot.endDate),
            maxBookings: parseInt(slot.maxBookings),
          }))
        };
      }
    }

    const updatedTour = await prisma.tour.update({
      where: { id: tourId },
      data: updateData,
      include: {
        guide: { select: { id: true, name: true, email: true, phone: true, profileImage: true } },
        availability: true
      }
    });

    const needsReverification = existingTour.isVerified && req.user.role !== 'ADMIN' && hasMajorChanges;
    res.json({
      status: 'success',
      message: needsReverification
        ? 'Tour updated! Major changes require admin re-verification.'
        : availabilityOnly ? 'Availability slots updated successfully!' : 'Tour updated successfully!',
      data: { tour: updatedTour }
    });
  } catch (error) {
    console.error('Update tour error:', error);
    res.status(500).json({ status: 'error', message: 'Error updating tour', error: error.message });
  }
};

// @desc    Delete tour
// @route   DELETE /api/tours/:tourId
// @access  Private/Guide (own tours only)
const deleteTour = async (req, res) => {
  try {
    const { tourId } = req.params;
    const tour = await prisma.tour.findUnique({
      where: { id: tourId },
      include: { bookings: true, reviews: true }
    });

    if (!tour) return res.status(404).json({ status: 'error', message: 'Tour not found' });
    if (tour.guideId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ status: 'error', message: 'You are not authorized to delete this tour' });
    }

    const ongoingBookings = tour.bookings.filter(b => b.status === 'PENDING' || b.status === 'CONFIRMED');
    if (ongoingBookings.length > 0) {
      return res.status(400).json({
        status: 'error',
        message: 'Cannot delete tour with ongoing bookings. Please complete or cancel all active bookings first.'
      });
    }

    const hasHistory = tour.bookings.some(b => b.status === 'COMPLETED') || tour.reviews.length > 0;
    if (hasHistory) {
      await prisma.tour.update({ where: { id: tourId }, data: { isActive: false } });
      return res.json({ status: 'success', message: 'Tour deactivated. History and reviews preserved.' });
    }

    await prisma.tourAvailability.deleteMany({ where: { tourId } });
    await prisma.tour.delete({ where: { id: tourId } });
    res.json({ status: 'success', message: 'Tour deleted successfully' });
  } catch (error) {
    console.error('Delete tour error:', error);
    res.status(500).json({ status: 'error', message: 'Error deleting tour', error: error.message });
  }
};

module.exports = { createTour, getAllTours, getTourById, getMyTours, updateTour, deleteTour };