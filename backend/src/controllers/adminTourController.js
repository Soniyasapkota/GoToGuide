const { prisma } = require('../config/database');
const { sendTourApprovalEmail, sendTourRejectionEmail } = require('../utils/emailUtils');

// @desc    Get all pending tour verifications
// @route   GET /api/admin/tours/pending
// @access  Private/Admin
const getPendingTours = async (req, res) => {
  try {
    const pendingTours = await prisma.tour.findMany({
      where: {
        verificationStatus: 'PENDING',
        isActive: true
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

    res.json({
      status: 'success',
      data: {
        tours: pendingTours,
        count: pendingTours.length
      }
    });
  } catch (error) {
    console.error('Get pending tours error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error fetching pending tours',
      error: error.message
    });
  }
};

// @desc    Get all tours (with filters) for admin
// @route   GET /api/admin/tours
// @access  Private/Admin
const getAllToursAdmin = async (req, res) => {
  try {
    const { status, guideId } = req.query;

    const whereClause = {};

    if (status) {
      whereClause.verificationStatus = status;
    }

    if (guideId) {
      whereClause.guideId = guideId;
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

    res.json({
      status: 'success',
      data: {
        tours,
        count: tours.length
      }
    });
  } catch (error) {
    console.error('Get all tours admin error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error fetching tours',
      error: error.message
    });
  }
};

// @desc    Approve tour
// @route   PUT /api/admin/tours/:tourId/approve
// @access  Private/Admin
const approveTour = async (req, res) => {
  try {
    const { tourId } = req.params;

    // Check if tour exists
    const tour = await prisma.tour.findUnique({
      where: { id: tourId },
      include: {
        guide: {
          select: {
            id: true,
            name: true,
            email: true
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

    if (tour.verificationStatus === 'APPROVED') {
      return res.status(400).json({
        status: 'error',
        message: 'Tour is already approved'
      });
    }

    // Approve tour
    const updatedTour = await prisma.tour.update({
      where: { id: tourId },
      data: {
        isVerified: true,
        verificationStatus: 'APPROVED'
      },
      include: {
        guide: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    // Send approval email to guide
    try {
      await sendTourApprovalEmail(
        tour.guide.email,
        tour.guide.name,
        tour.title,
        tour.id
      );
    } catch (emailError) {
      console.error('Failed to send tour approval email:', emailError);
    }

    res.json({
      status: 'success',
      message: 'Tour approved successfully',
      data: { tour: updatedTour }
    });
  } catch (error) {
    console.error('Approve tour error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error approving tour',
      error: error.message
    });
  }
};

// @desc    Reject tour
// @route   PUT /api/admin/tours/:tourId/reject
// @access  Private/Admin
const rejectTour = async (req, res) => {
  try {
    const { tourId } = req.params;
    const { reason } = req.body;

    if (!reason || reason.trim() === '') {
      return res.status(400).json({
        status: 'error',
        message: 'Rejection reason is required'
      });
    }

    // Check if tour exists
    const tour = await prisma.tour.findUnique({
      where: { id: tourId },
      include: {
        guide: {
          select: {
            id: true,
            name: true,
            email: true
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

    // Reject tour
    const updatedTour = await prisma.tour.update({
      where: { id: tourId },
      data: {
        isVerified: false,
        verificationStatus: 'REJECTED'
      },
      include: {
        guide: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    // Send rejection email to guide
    try {
      await sendTourRejectionEmail(
        tour.guide.email,
        tour.guide.name,
        tour.title,
        reason,
        tour.id
      );
    } catch (emailError) {
      console.error('Failed to send tour rejection email:', emailError);
    }

    res.json({
      status: 'success',
      message: 'Tour rejected',
      data: {
        tour: updatedTour,
        rejectionReason: reason
      }
    });
  } catch (error) {
    console.error('Reject tour error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error rejecting tour',
      error: error.message
    });
  }
};

// @desc    Get tour details (admin view)
// @route   GET /api/admin/tours/:tourId
// @access  Private/Admin
const getTourDetailsAdmin = async (req, res) => {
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
            profileImage: true,
            isGuideVerified: true,
            guideVerificationStatus: true
          }
        },
        bookings: {
          include: {
            tourist: {
              select: {
                id: true,
                name: true,
                email: true
              }
            }
          },
          orderBy: {
            createdAt: 'desc'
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
          }
        },
        _count: {
          select: {
            bookings: true,
            reviews: true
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

    // Calculate average rating
    const avgRating = tour.reviews.length > 0
      ? tour.reviews.reduce((sum, r) => sum + r.rating, 0) / tour.reviews.length
      : 0;

    res.json({
      status: 'success',
      data: {
        tour: {
          ...tour,
          averageRating: parseFloat(avgRating.toFixed(1))
        }
      }
    });
  } catch (error) {
    console.error('Get tour details admin error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error fetching tour details',
      error: error.message
    });
  }
};

module.exports = {
  getPendingTours,
  getAllToursAdmin,
  approveTour,
  rejectTour,
  getTourDetailsAdmin
};