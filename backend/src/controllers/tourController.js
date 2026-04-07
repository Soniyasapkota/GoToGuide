const { prisma } = require('../config/database');
const { deleteFile } = require('../config/fileStorage');
const { notifyAllTourists } = require('../helpers/notificationHelper');


// @desc    Create a new tour
// @route   POST /api/tours
const createTour = async (req, res) => {
  try {
    const {
      title,
      description,
      destination,
      duration,
      price,
      maxGroupSize,
      difficulty,
      inclusions,
      exclusions,
      itinerary,
      mapData,
      images,
      availability,
      category
    } = req.body;
 
    if (!title || !description || !destination || !duration || !price || !maxGroupSize || !difficulty) {
      return res.status(400).json({
        status: 'error',
        message: 'Please provide all required fields'
      });
    }
 
    const parsedInclusions = typeof inclusions === 'string' ? JSON.parse(inclusions) : inclusions;
    const parsedExclusions = typeof exclusions === 'string' ? JSON.parse(exclusions) : exclusions;
    const parsedItinerary = typeof itinerary === 'string' ? JSON.parse(itinerary) : itinerary;
    const parsedMapData = typeof mapData === 'string' ? JSON.parse(mapData) : mapData;
    const parsedImages = typeof images === 'string' ? JSON.parse(images) : images;
    const parsedAvailability = typeof availability === 'string' ? JSON.parse(availability) : availability;
 
    // Create tour with availability
    const tour = await prisma.tour.create({
      data: {
        title,
        description,
        destination,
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
        guide: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            profileImage: true
          }
        },
        availability: true
      }
    });
 
    // ✅ NOTIFY ALL TOURISTS ABOUT NEW TOUR (only if tour has availability)
    if (tour.availability && tour.availability.length > 0) {
      try {
        await notifyAllTourists(
          'NEW_TOUR',
          'New Tour Available!',
          `${req.user.name} posted a new tour: ${title} in ${destination}`,
          `/tours/${tour.id}`,
          req.user.id,
          {
            tourId: tour.id,
            destination,
            price: parseFloat(price)
          }
        );
      } catch (notifError) {
        console.error('Notification error:', notifError);
        // Don't fail tour creation if notification fails
      }
    }
 
    res.status(201).json({
      status: 'success',
      message: 'Tour created successfully! It will be visible after admin verification.',
      data: { tour }
    });
  } catch (error) {
    console.error('Create tour error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error creating tour',
      error: error.message
    });
  }
};

// @desc    Get all tours (with filters)
// @route   GET /api/tours
// @access  Public
const getAllTours = async (req, res) => {
  try {
    const { 
      destination, 
      difficulty, 
      minPrice, 
      maxPrice, 
      verified,
      guideId,
      search,
      category
    } = req.query;

    // Build where clause
    const whereClause = {
      isActive: true
    };

    // Only show verified tours to non-admin users
    if (req.user?.role !== 'ADMIN') {
      whereClause.isVerified = true;
      whereClause.verificationStatus = 'APPROVED';
    }

    if (destination) {
      whereClause.destination = {
        contains: destination,
        mode: 'insensitive'
      };
    }

    if (difficulty) {
      whereClause.difficulty = difficulty;
    }

    if (minPrice || maxPrice) {
      whereClause.price = {};
      if (minPrice) whereClause.price.gte = parseFloat(minPrice);
      if (maxPrice) whereClause.price.lte = parseFloat(maxPrice);
    }

    if (verified !== undefined) {
      whereClause.isVerified = verified === 'true';
    }

    if (guideId) {
      whereClause.guideId = guideId;
    }

    if (category) {
      whereClause.category = category;
    }

    if (search) {
      whereClause.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { destination: { contains: search, mode: 'insensitive' } }
      ];
    }

    const tours = await prisma.tour.findMany({
      where: whereClause,
      include: {
        guide: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            profileImage: true
          }
        },
        _count: {
          select: {
            bookings: true,
            reviews: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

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

        return {
          ...tour,
          averageRating: parseFloat(avgRating.toFixed(1)),
          reviewCount: reviews.length
        };
      })
    );

    res.json({
      status: 'success',
      data: {
        tours: toursWithRatings,
        count: toursWithRatings.length
      }
    });
  } catch (error) {
    console.error('Get all tours error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error fetching tours',
      error: error.message
    });
  }
};

// @desc    Get single tour by ID
// @route   GET /api/tours/:tourId
// @access  Public
const getTourById = async (req, res) => {
  try {
    const { tourId } = req.params;

    const tour = await prisma.tour.findUnique({
      where: { id: tourId },
      include: {
        guide: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            profileImage: true
          }
        },
        reviews: {
          include: {
            tourist: {
              select: {
                id: true,
                name: true,
                profileImage: true
              }
            }
          },
          orderBy: {
            createdAt: 'desc'
          }
        },
        availability: {
          orderBy: {
            startDate: 'asc'
          }
        },
        _count: {
          select: {
            bookings: true
          }
        }
      }
    });

    if (!tour) {
      return res.status(404).json({
        status: 'error',
        message: 'Tour not found'
      });
    }

    if (
      !tour.isVerified && 
      req.user?.id !== tour.guideId && 
      req.user?.role !== 'ADMIN'
    ) {
      return res.status(403).json({
        status: 'error',
        message: 'This tour is not yet verified'
      });
    }

    const avgRating = tour.reviews.length > 0
      ? tour.reviews.reduce((sum, r) => sum + r.rating, 0) / tour.reviews.length
      : 0;

    res.json({
      status: 'success',
      data: {
        tour: {
          ...tour,
          averageRating: parseFloat(avgRating.toFixed(1)),
          reviewCount: tour.reviews.length
        }
      }
    });
  } catch (error) {
    console.error('Get tour by ID error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error fetching tour',
      error: error.message
    });
  }
};

// @desc    Get guide's own tours
// @route   GET /api/tours/my-tours
// @access  Private/Guide
const getMyTours = async (req, res) => {
  try {
    const tours = await prisma.tour.findMany({
      where: {
        guideId: req.user.id
        // intentionally no isActive filter — guides see all their tours,
        // including soft-deleted (deactivated) ones with history
      },
      include: {
        _count: {
          select: {
            bookings: true,
            reviews: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    // Add average ratings
    const toursWithRatings = await Promise.all(
      tours.map(async (tour) => {
        const reviews = await prisma.review.findMany({
          where: { tourId: tour.id },
          select: { rating: true }
        });

        const avgRating = reviews.length > 0
          ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
          : 0;

        return {
          ...tour,
          averageRating: parseFloat(avgRating.toFixed(1))
        };
      })
    );

    res.json({
      status: 'success',
      data: {
        tours: toursWithRatings,
        count: toursWithRatings.length
      }
    });
  } catch (error) {
    console.error('Get my tours error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error fetching tours',
      error: error.message
    });
  }
};

// @desc    Update tour
// @route   PUT /api/tours/:tourId
// @access  Private/Guide (own tours only)
// Fields that require admin re-verification when changed
const MAJOR_FIELDS = ['title', 'description', 'destination', 'duration', 'price', 'maxGroupSize', 'difficulty', 'inclusions', 'exclusions', 'itinerary', 'mapData', 'images'];

// @desc    Update tour
// @route   PUT /api/tours/:tourId
// @access  Private/Guide (own tours only)
const updateTour = async (req, res) => {
  try {
    const { tourId } = req.params;
    const {
      title,
      description,
      destination,
      duration,
      price,
      maxGroupSize,
      difficulty,
      inclusions,
      exclusions,
      itinerary,
      mapData,
      images,
      isActive,
      availability,
      category
    } = req.body;

    const existingTour = await prisma.tour.findUnique({
      where: { id: tourId }
    });

    if (!existingTour) {
      return res.status(404).json({
        status: 'error',
        message: 'Tour not found'
      });
    }

    if (existingTour.guideId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({
        status: 'error',
        message: 'You are not authorized to update this tour'
      });
    }

    // Detect which major fields are actually being changed
    const hasMajorChanges = MAJOR_FIELDS.some(field => req.body[field] !== undefined);

    // Only availability is being updated — no major fields touched
    const availabilityOnly = !hasMajorChanges && availability !== undefined;

    const updateData = {
      ...(title && { title }),
      ...(description && { description }),
      ...(destination && { destination }),
      ...(duration && { duration: parseInt(duration) }),
      ...(price && { price: parseFloat(price) }),
      ...(maxGroupSize && { maxGroupSize: parseInt(maxGroupSize) }),
      ...(difficulty && { difficulty }),
      ...(category && { category }),
      ...(isActive !== undefined && { isActive }),
    };

    if (inclusions) {
      updateData.inclusions = typeof inclusions === 'string' ? JSON.parse(inclusions) : inclusions;
    }
    if (exclusions) {
      updateData.exclusions = typeof exclusions === 'string' ? JSON.parse(exclusions) : exclusions;
    }
    if (itinerary) {
      updateData.itinerary = typeof itinerary === 'string' ? JSON.parse(itinerary) : itinerary;
    }
    if (mapData) {
      updateData.mapData = typeof mapData === 'string' ? JSON.parse(mapData) : mapData;
    }
    if (images) {
      updateData.images = typeof images === 'string' ? JSON.parse(images) : images;
    }

    // Only trigger re-verification for major field changes, not availability-only updates
    if (existingTour.isVerified && req.user.role !== 'ADMIN' && hasMajorChanges) {
      updateData.isVerified = false;
      updateData.verificationStatus = 'PENDING';
    }

    // Handle availability updates — always append new slots, never wipe existing ones
    // This lets guides add future months without losing past/current slots
    if (availability) {
      const parsedAvailability = typeof availability === 'string' ? JSON.parse(availability) : availability;

      // Separate new slots (no id) from existing ones (have id)
      const newSlots = parsedAvailability.filter(slot => !slot.id);
      const existingSlotIds = parsedAvailability.filter(slot => slot.id).map(slot => slot.id);

      // Remove slots that were explicitly deleted by the guide (not in the submitted list)
      const currentSlots = await prisma.tourAvailability.findMany({ where: { tourId } });
      const slotsToDelete = currentSlots
        .filter(s => !existingSlotIds.includes(s.id))
        // Only delete future slots with no bookings; keep past/booked ones
        .filter(s => new Date(s.startDate) > new Date());

      if (slotsToDelete.length > 0) {
        await prisma.tourAvailability.deleteMany({
          where: { id: { in: slotsToDelete.map(s => s.id) } }
        });
      }

      // Add the brand-new slots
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
        guide: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            profileImage: true
          }
        },
        availability: true
      }
    });

    const needsReverification = existingTour.isVerified && req.user.role !== 'ADMIN' && hasMajorChanges;

    res.json({
      status: 'success',
      message: needsReverification
        ? 'Tour updated successfully! Major changes require admin re-verification.'
        : availabilityOnly
          ? 'Availability slots updated successfully!'
          : 'Tour updated successfully!',
      data: { tour: updatedTour }
    });
  } catch (error) {
    console.error('Update tour error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error updating tour',
      error: error.message
    });
  }
};

// @desc    Delete tour
// @route   DELETE /api/tours/:tourId
// @access  Private/Guide (own tours only)
const deleteTour = async (req, res) => {
  try {
    const { tourId } = req.params;

    // Check if tour exists and belongs to guide — include bookings + reviews
    const tour = await prisma.tour.findUnique({
      where: { id: tourId },
      include: {
        bookings: true,
        reviews: true
      }
    });

    if (!tour) {
      return res.status(404).json({
        status: 'error',
        message: 'Tour not found'
      });
    }

    if (tour.guideId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({
        status: 'error',
        message: 'You are not authorized to delete this tour'
      });
    }

    // Block deletion if there are ongoing (PENDING or CONFIRMED) bookings
    const ongoingBookings = tour.bookings.filter(
      b => b.status === 'PENDING' || b.status === 'CONFIRMED'
    );

    if (ongoingBookings.length > 0) {
      return res.status(400).json({
        status: 'error',
        message: 'Cannot delete tour with ongoing bookings. Please complete or cancel all active bookings first.'
      });
    }

    const hasCompletedBookings = tour.bookings.some(b => b.status === 'COMPLETED');
    const hasReviews = tour.reviews.length > 0;

    if (hasCompletedBookings || hasReviews) {
      // Soft delete — keeps history visible for tourists and guides who booked/reviewed
      await prisma.tour.update({
        where: { id: tourId },
        data: { isActive: false }
      });

      return res.json({
        status: 'success',
        message: 'Tour has been deactivated. Completed tour history and reviews are preserved for tourists.'
      });
    }

    // No history at all — hard delete (cascade availability slots; other relations already gone)
    await prisma.tourAvailability.deleteMany({ where: { tourId } });
    await prisma.tour.delete({ where: { id: tourId } });

    res.json({
      status: 'success',
      message: 'Tour deleted successfully'
    });
  } catch (error) {
    console.error('Delete tour error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error deleting tour',
      error: error.message
    });
  }
};

module.exports = {
  createTour,
  getAllTours,
  getTourById,
  getMyTours,
  updateTour,
  deleteTour
};