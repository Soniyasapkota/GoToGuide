const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client'); // ADD THIS LINE

const prisma = new PrismaClient(); // ADD THIS LINE

// Guide management
const {
  getPendingGuides,
  getAllGuides,
  approveGuide,
  rejectGuide,
  getGuideDetails
} = require('../controllers/adminController');

// Tour management
const {
  getPendingTours,
  getAllToursAdmin,
  approveTour,
  rejectTour,
  getTourDetailsAdmin
} = require('../controllers/adminTourController');

const { authenticate, authorizeRoles } = require('../middleware/auth');

// All routes require authentication and admin role
router.use(authenticate);
router.use(authorizeRoles('ADMIN'));

// Guide verification routes
router.get('/guides/pending', getPendingGuides);
router.get('/guides', getAllGuides);
router.get('/guides/:guideId', getGuideDetails);
router.put('/guides/:guideId/approve', approveGuide);
router.put('/guides/:guideId/reject', rejectGuide);

// Tour verification routes
router.get('/tours/pending', getPendingTours);
router.get('/tours', getAllToursAdmin);
router.get('/tours/:tourId', getTourDetailsAdmin);
router.put('/tours/:tourId/approve', approveTour);
router.put('/tours/:tourId/reject', rejectTour);

// Get Admin Revenue Summary
router.get('/revenue', async (req, res) => {
  try {
    const revenue = await prisma.adminRevenue.findMany({
      include: {
        booking: {
          include: {
            tour: true,
            tourist: { select: { name: true, email: true } },
            guide: { select: { name: true, email: true } }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    const totalRevenue = revenue.reduce(
      (sum, r) => sum + parseFloat(r.amount), 0
    );

    res.json({
      status: 'success',
      data: {
        totalRevenue,
        transactions: revenue.length,
        revenue
      }
    });

  } catch (error) {
    console.error('Get revenue error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch revenue'
    });
  }
});

// Get Pending Withdrawals
router.get('/withdrawals/pending', async (req, res) => {
  try {
    const withdrawals = await prisma.withdrawal.findMany({
      where: { status: 'PENDING' },
      include: {
        guide: { select: { id: true, name: true, email: true, phone: true } }
      },
      orderBy: { createdAt: 'asc' }
    });

    res.json({
      status: 'success',
      data: { withdrawals }
    });

  } catch (error) {
    console.error('Get pending withdrawals error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch withdrawals'
    });
  }
});

// Approve/Reject Withdrawal
router.put('/withdrawals/:id/:action', async (req, res) => {
  try {
    const { id, action } = req.params;
    const { rejectionReason } = req.body;

    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid action'
      });
    }

    const withdrawal = await prisma.withdrawal.update({
      where: { id },
      data: {
        status: action === 'approve' ? 'APPROVED' : 'REJECTED',
        reviewedBy: req.user.id, // Changed from userId to id
        reviewedAt: new Date(),
        rejectionReason: action === 'reject' ? rejectionReason : null
      }
    });

    res.json({
      status: 'success',
      message: `Withdrawal ${action}d`,
      data: { withdrawal }
    });

  } catch (error) {
    console.error('Update withdrawal error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to update withdrawal'
    });
  }
});

module.exports = router;