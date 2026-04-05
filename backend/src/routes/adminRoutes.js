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

const { createNotification } = require('../helpers/notificationHelper');
const { authenticate, authorizeRoles } = require('../middleware/auth');  // ← ADD THIS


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
      return res.status(400).json({ status: 'error', message: 'Invalid action' });
    }

    const existing = await prisma.withdrawal.findUnique({
      where: { id },
      include: { guide: { select: { id: true, name: true } } }
    });
    if (!existing) return res.status(404).json({ status: 'error', message: 'Withdrawal not found' });

    const withdrawal = await prisma.withdrawal.update({
      where: { id },
      data: {
        status:          action === 'approve' ? 'APPROVED' : 'REJECTED',
        reviewedBy:      req.user.id,
        reviewedAt:      new Date(),
        rejectionReason: action === 'reject' ? rejectionReason : null,
        transferredAt:   action === 'approve' ? new Date() : null,
      }
    });

    // Notify guide
    try {
      const amount = parseFloat(existing.amount);
      const method = existing.withdrawalMethod || 'bank';
      const methodLabel = method === 'paypal' ? 'PayPal' : method === 'khalti' ? 'Khalti' : 'bank transfer';

      if (action === 'approve') {
        await createNotification(
          existing.guide.id,
          'PAYMENT_SUCCESS',
          'Withdrawal Approved! 💸',
          `Your withdrawal of $${amount.toFixed(2)} via ${methodLabel} has been approved and is being processed.`,
          '/guide/earnings',
          null,
          { withdrawalId: id, amount }
        );
      } else {
        await createNotification(
          existing.guide.id,
          'PAYMENT_FAILED',
          'Withdrawal Rejected',
          `Your withdrawal request of $${amount.toFixed(2)} was rejected. ${rejectionReason ? `Reason: ${rejectionReason}` : 'Please contact support.'}`,
          '/guide/earnings',
          null,
          { withdrawalId: id, amount, reason: rejectionReason }
        );
      }
    } catch (notifErr) {
      console.error('Notification error:', notifErr);
    }

    res.json({ status: 'success', message: `Withdrawal ${action}d`, data: { withdrawal } });

  } catch (error) {
    console.error('Update withdrawal error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to update withdrawal' });
  }
});

// ── GET /api/admin/stats ─────────────────────────────────────────────────────
router.get('/stats', async (req, res) => {
  try {
    const now = new Date();
    const thirtyDaysAgo = new Date(now - 30 * 24 * 60 * 60 * 1000);

    const [
      totalTourists, totalGuides, approvedGuides, pendingGuides,
      totalTours, totalBookings, confirmedBookings, completedBookings,
      cancelledBookings, pendingWithdrawals, suspendedUsers,
      newUsersThisMonth, revenueRows
    ] = await Promise.all([
      prisma.user.count({ where: { role: 'TOURIST', isSuspended: false } }),
      prisma.user.count({ where: { role: 'GUIDE' } }),
      prisma.user.count({ where: { role: 'GUIDE', guideVerificationStatus: 'APPROVED' } }),
      prisma.user.count({ where: { role: 'GUIDE', guideVerificationStatus: 'PENDING' } }),
      prisma.tour.count({ where: { isActive: true, verificationStatus: 'APPROVED' } }),
      prisma.booking.count(),
      prisma.booking.count({ where: { status: 'CONFIRMED' } }),
      prisma.booking.count({ where: { status: 'COMPLETED' } }),
      prisma.booking.count({ where: { status: 'CANCELLED' } }),
      prisma.withdrawal.count({ where: { status: 'PENDING' } }),
      prisma.user.count({ where: { isSuspended: true } }),
      prisma.user.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
      prisma.adminRevenue.findMany({ select: { amount: true, createdAt: true } })
    ]);

    const totalRevenue = revenueRows.reduce((s, r) => s + parseFloat(r.amount), 0);
    const revenueThisMonth = revenueRows
      .filter(r => new Date(r.createdAt) >= thirtyDaysAgo)
      .reduce((s, r) => s + parseFloat(r.amount), 0);

    // Monthly booking counts for the last 6 months
    const sixMonthsAgo = new Date(now);
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0, 0, 0, 0);

    const recentBookings = await prisma.booking.findMany({
      where: { createdAt: { gte: sixMonthsAgo } },
      select: { createdAt: true, status: true, totalAmount: true },
    });

    // Group by month
    const monthMap = {};
    for (let i = 0; i < 6; i++) {
      const d = new Date(now);
      d.setMonth(d.getMonth() - (5 - i));
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      monthMap[key] = { bookings: 0, revenue: 0 };
    }
    recentBookings.forEach(b => {
      const key = `${new Date(b.createdAt).getFullYear()}-${String(new Date(b.createdAt).getMonth() + 1).padStart(2, '0')}`;
      if (monthMap[key]) {
        monthMap[key].bookings++;
        if (b.status !== 'CANCELLED') monthMap[key].revenue += parseFloat(b.totalAmount || 0) * 0.15;
      }
    });

    res.json({
      status: 'success',
      data: {
        users: { totalTourists, totalGuides, approvedGuides, pendingGuides, suspendedUsers, newUsersThisMonth },
        tours: { totalTours },
        bookings: { totalBookings, confirmedBookings, completedBookings, cancelledBookings },
        revenue: { totalRevenue, revenueThisMonth },
        withdrawals: { pendingWithdrawals },
        chart: {
          labels: Object.keys(monthMap).map(k => { const [y, m] = k.split('-'); return new Date(y, m - 1).toLocaleString('default', { month: 'short' }); }),
          bookings: Object.values(monthMap).map(v => v.bookings),
          revenue: Object.values(monthMap).map(v => parseFloat(v.revenue.toFixed(2)))
        }
      }
    });
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to fetch stats' });
  }
});

// ── GET /api/admin/users ─────────────────────────────────────────────────────
router.get('/users', async (req, res) => {
  try {
    const { role, search, suspended, page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const where = {};
    if (role) where.role = role;
    if (suspended === 'true') where.isSuspended = true;
    if (search) where.OR = [
      { name:  { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
    ];

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where, skip, take: parseInt(limit),
        select: {
          id: true, name: true, email: true, role: true, phone: true,
          profileImage: true, isEmailVerified: true, isGuideVerified: true,
          guideVerificationStatus: true, isSuspended: true, suspendedAt: true,
          suspendReason: true, createdAt: true,
          _count: { select: { touristBookings: true, guideTours: true, reviews: true } }
        },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.user.count({ where })
    ]);

    res.json({ status: 'success', data: { users, total, page: parseInt(page), limit: parseInt(limit) } });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to fetch users' });
  }
});

// ── GET /api/admin/users/:userId ─────────────────────────────────────────────
router.get('/users/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true, name: true, email: true, role: true, phone: true,
        profileImage: true, isEmailVerified: true, isGuideVerified: true,
        guideVerificationStatus: true, isSuspended: true, suspendedAt: true,
        suspendReason: true, createdAt: true, city: true, country: true,
        languagesSpoken: true, bio: true,
        _count: { select: { touristBookings: true, guideTours: true, reviews: true, guideBookings: true } },
        touristBookings: {
          take: 5, orderBy: { createdAt: 'desc' },
          select: { id: true, status: true, totalAmount: true, createdAt: true, tour: { select: { title: true } } }
        },
        guideTours: {
          take: 5, orderBy: { createdAt: 'desc' },
          select: { id: true, title: true, destination: true, isActive: true, verificationStatus: true }
        }
      }
    });
    if (!user) return res.status(404).json({ status: 'error', message: 'User not found' });
    res.json({ status: 'success', data: { user } });
  } catch (error) {
    console.error('Get user detail error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to fetch user' });
  }
});

// ── PUT /api/admin/users/:userId/suspend ─────────────────────────────────────
router.put('/users/:userId/suspend', async (req, res) => {
  try {
    const { userId } = req.params;
    const { reason } = req.body;
    if (!reason) return res.status(400).json({ status: 'error', message: 'Suspension reason is required' });

    const user = await prisma.user.update({
      where: { id: userId },
      data: { isSuspended: true, suspendedAt: new Date(), suspendReason: reason },
      select: { id: true, name: true, email: true, role: true }
    });

    try {
      await createNotification(userId, 'BOOKING_CANCELLED', 'Account Suspended',
        `Your account has been suspended. Reason: ${reason}. Contact support to appeal.`,
        null, null, { reason });
    } catch (e) { console.error('Notification error:', e); }

    res.json({ status: 'success', message: `${user.name}'s account suspended`, data: { user } });
  } catch (error) {
    console.error('Suspend error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to suspend user' });
  }
});

// ── PUT /api/admin/users/:userId/unsuspend ───────────────────────────────────
router.put('/users/:userId/unsuspend', async (req, res) => {
  try {
    const { userId } = req.params;
    const user = await prisma.user.update({
      where: { id: userId },
      data: { isSuspended: false, suspendedAt: null, suspendReason: null },
      select: { id: true, name: true, email: true, role: true }
    });

    try {
      await createNotification(userId, 'PAYMENT_SUCCESS', 'Account Reinstated',
        'Your account suspension has been lifted. You can now use the platform again.',
        null, null, {});
    } catch (e) { console.error('Notification error:', e); }

    res.json({ status: 'success', message: `${user.name}'s account reinstated`, data: { user } });
  } catch (error) {
    console.error('Unsuspend error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to unsuspend user' });
  }
});

module.exports = router;