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
      availability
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
      search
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
        guideId: req.user.id,
          isActive: true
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
// Update updateTour to handle availability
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
      availability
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

    const updateData = {
      ...(title && { title }),
      ...(description && { description }),
      ...(destination && { destination }),
      ...(duration && { duration: parseInt(duration) }),
      ...(price && { price: parseFloat(price) }),
      ...(maxGroupSize && { maxGroupSize: parseInt(maxGroupSize) }),
      ...(difficulty && { difficulty }),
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

    if (existingTour.isVerified && req.user.role !== 'ADMIN') {
      updateData.isVerified = false;
      updateData.verificationStatus = 'PENDING';
    }

    // Handle availability updates
    if (availability) {
      const parsedAvailability = typeof availability === 'string' ? JSON.parse(availability) : availability;
      
      // Delete old availability and create new ones
      await prisma.tourAvailability.deleteMany({
        where: { tourId }
      });

      updateData.availability = {
        create: parsedAvailability.map(slot => ({
          startDate: new Date(slot.startDate),
          endDate: new Date(slot.endDate),
          maxBookings: parseInt(slot.maxBookings),
         
        }))
      };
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

    res.json({
      status: 'success',
      message: existingTour.isVerified && req.user.role !== 'ADMIN' 
        ? 'Tour updated successfully! It will need admin re-verification.'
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

    // Check if tour exists and belongs to guide
    const tour = await prisma.tour.findUnique({
      where: { id: tourId },
      include: {
        bookings: true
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

    // Check for active bookings
    const activeBookings = tour.bookings.filter(
      b => b.status === 'CONFIRMED' || b.status === 'PENDING'
    );

    if (activeBookings.length > 0) {
      return res.status(400).json({
        status: 'error',
        message: 'Cannot delete tour with active bookings. Please complete or cancel them first.'
      });
    }

    // Soft delete - set isActive to false instead of deleting
    await prisma.tour.update({
      where: { id: tourId },
      data: { isActive: false }
    });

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