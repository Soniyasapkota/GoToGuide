const { prisma } = require('../config/database');
const { sendGuideApprovalEmail, sendGuideRejectionEmail } = require('../utils/emailUtils');

// @desc    Get all pending guide verification requests
// @route   GET /api/admin/guides/pending
// @access  Private/Admin
const getPendingGuides = async (req, res) => {
  try {
    const pendingGuides = await prisma.user.findMany({
      where: {
        role: 'GUIDE',
        guideVerificationStatus: 'PENDING'
      },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        profileImage: true,
        guideDocuments: true,
        isEmailVerified: true,
        createdAt: true
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    res.json({
      status: 'success',
      data: {
        guides: pendingGuides,
        count: pendingGuides.length
      }
    });
  } catch (error) {
    console.error('Get pending guides error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error fetching pending guides',
      error: error.message
    });
  }
};

// @desc    Get all guides (with filters)
// @route   GET /api/admin/guides
// @access  Private/Admin
const getAllGuides = async (req, res) => {
  try {
    const { status } = req.query; // PENDING, APPROVED, REJECTED

    const whereClause = {
      role: 'GUIDE'
    };

    if (status) {
      whereClause.guideVerificationStatus = status;
    }

    const guides = await prisma.user.findMany({
      where: whereClause,
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        profileImage: true,
        guideDocuments: true,
        isEmailVerified: true,
        isGuideVerified: true,
        guideVerificationStatus: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            guideTours: true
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
        guides,
        count: guides.length
      }
    });
  } catch (error) {
    console.error('Get all guides error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error fetching guides',
      error: error.message
    });
  }
};

// @desc    Approve guide verification
// @route   PUT /api/admin/guides/:guideId/approve
// @access  Private/Admin
const approveGuide = async (req, res) => {
  try {
    const { guideId } = req.params;

    // Check if guide exists
    const guide = await prisma.user.findUnique({
      where: { id: guideId }
    });

    if (!guide) {
      return res.status(404).json({
        status: 'error',
        message: 'Guide not found'
      });
    }

    if (guide.role !== 'GUIDE') {
      return res.status(400).json({
        status: 'error',
        message: 'User is not a guide'
      });
    }

    if (guide.guideVerificationStatus === 'APPROVED') {
      return res.status(400).json({
        status: 'error',
        message: 'Guide is already approved'
      });
    }

    // Check if documents are submitted
    if (!guide.guideDocuments || guide.guideDocuments.length === 0) {
      return res.status(400).json({
        status: 'error',
        message: 'Cannot approve guide without documents'
      });
    }

    // Approve guide
    const updatedGuide = await prisma.user.update({
      where: { id: guideId },
      data: {
        isGuideVerified: true,
        guideVerificationStatus: 'APPROVED'
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isGuideVerified: true,
        guideVerificationStatus: true
      }
    });

    // Send approval notification email to guide
    try {
      await sendGuideApprovalEmail(updatedGuide.email, updatedGuide.name);
    } catch (emailError) {
      console.error('Failed to send approval email:', emailError);
      // Don't fail the request if email fails
    }

    res.json({
      status: 'success',
      message: 'Guide approved successfully',
      data: { guide: updatedGuide }
    });
  } catch (error) {
    console.error('Approve guide error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error approving guide',
      error: error.message
    });
  }
};

// @desc    Reject guide verification
// @route   PUT /api/admin/guides/:guideId/reject
// @access  Private/Admin
const rejectGuide = async (req, res) => {
  try {
    const { guideId } = req.params;
    const { reason } = req.body;

    if (!reason || reason.trim() === '') {
      return res.status(400).json({
        status: 'error',
        message: 'Rejection reason is required'
      });
    }

    // Check if guide exists
    const guide = await prisma.user.findUnique({
      where: { id: guideId }
    });

    if (!guide) {
      return res.status(404).json({
        status: 'error',
        message: 'Guide not found'
      });
    }

    if (guide.role !== 'GUIDE') {
      return res.status(400).json({
        status: 'error',
        message: 'User is not a guide'
      });
    }

    // Reject guide - keep documents so they can resubmit
    const updatedGuide = await prisma.user.update({
      where: { id: guideId },
      data: {
        isGuideVerified: false,
        guideVerificationStatus: 'REJECTED'
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isGuideVerified: true,
        guideVerificationStatus: true
      }
    });

    // Send rejection notification email to guide with reason
    try {
      await sendGuideRejectionEmail(updatedGuide.email, updatedGuide.name, reason);
    } catch (emailError) {
      console.error('Failed to send rejection email:', emailError);
      // Don't fail the request if email fails
    }

    res.json({
      status: 'success',
      message: 'Guide rejected',
      data: { 
        guide: updatedGuide,
        rejectionReason: reason
      }
    });
  } catch (error) {
    console.error('Reject guide error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error rejecting guide',
      error: error.message
    });
  }
};

// @desc    Get guide details
// @route   GET /api/admin/guides/:guideId
// @access  Private/Admin
const getGuideDetails = async (req, res) => {
  try {
    const { guideId } = req.params;

    const guide = await prisma.user.findUnique({
      where: { id: guideId },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        profileImage: true,
        role: true,
        isEmailVerified: true,
        isGuideVerified: true,
        guideVerificationStatus: true,
        guideDocuments: true,
        createdAt: true,
        updatedAt: true,
        guideTours: {
          select: {
            id: true,
            title: true,
            destination: true,
            price: true,
            isVerified: true,
            verificationStatus: true,
            createdAt: true
          }
        },
        _count: {
          select: {
            guideTours: true
          }
        }
      }
    });

    if (!guide) {
      return res.status(404).json({
        status: 'error',
        message: 'Guide not found'
      });
    }

    res.json({
      status: 'success',
      data: { guide }
    });
  } catch (error) {
    console.error('Get guide details error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error fetching guide details',
      error: error.message
    });
  }
};

module.exports = {
  getPendingGuides,
  getAllGuides,
  approveGuide,
  rejectGuide,
  getGuideDetails
};