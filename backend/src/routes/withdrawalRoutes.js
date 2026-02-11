
const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const prisma = new PrismaClient();

// Get Guide Earnings Summary
router.get('/earnings', authenticate, authorizeRoles('GUIDE'), async (req, res) => {
  try {
    const guideId = req.user.userId;

    // Get all confirmed bookings
    const bookings = await prisma.booking.findMany({
      where: {
        guideId,
        status: 'CONFIRMED',
        paymentStatus: 'SUCCEEDED'
      }
    });

    const totalEarnings = bookings.reduce(
      (sum, b) => sum + parseFloat(b.guideEarnings), 0
    );

    // Get total withdrawn
    const withdrawals = await prisma.withdrawal.findMany({
      where: {
        guideId,
        status: { in: ['APPROVED', 'COMPLETED'] }
      }
    });

    const totalWithdrawn = withdrawals.reduce(
      (sum, w) => sum + parseFloat(w.amount), 0
    );

    const availableBalance = totalEarnings - totalWithdrawn;

    res.json({
      status: 'success',
      data: {
        totalEarnings,
        totalWithdrawn,
        availableBalance,
        bookings: bookings.length
      }
    });

  } catch (error) {
    console.error('Get earnings error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch earnings'
    });
  }
});

// Request Withdrawal
router.post('/request', authenticate, authorizeRoles('GUIDE'), async (req, res) => {
  try {
    const guideId = req.user.userId;
    const { amount, accountName, accountNumber, bankName, swiftCode } = req.body;

    if (!amount || amount <= 0) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid amount'
      });
    }

    // Check available balance
    const bookings = await prisma.booking.findMany({
      where: {
        guideId,
        status: 'CONFIRMED',
        paymentStatus: 'SUCCEEDED'
      }
    });

    const totalEarnings = bookings.reduce(
      (sum, b) => sum + parseFloat(b.guideEarnings), 0
    );

    const withdrawals = await prisma.withdrawal.findMany({
      where: {
        guideId,
        status: { in: ['APPROVED', 'COMPLETED'] }
      }
    });

    const totalWithdrawn = withdrawals.reduce(
      (sum, w) => sum + parseFloat(w.amount), 0
    );

    const availableBalance = totalEarnings - totalWithdrawn;

    if (amount > availableBalance) {
      return res.status(400).json({
        status: 'error',
        message: 'Insufficient balance'
      });
    }

    // Create withdrawal request
    const withdrawal = await prisma.withdrawal.create({
      data: {
        guideId,
        amount,
        accountName,
        accountNumber,
        bankName,
        swiftCode,
        status: 'PENDING'
      }
    });

    res.json({
      status: 'success',
      message: 'Withdrawal request submitted',
      data: { withdrawal }
    });

  } catch (error) {
    console.error('Withdrawal request error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to create withdrawal request'
    });
  }
});

// Get My Withdrawal Requests
router.get('/my-requests', authenticate, authorizeRoles('GUIDE'), async (req, res) => {
  try {
    const withdrawals = await prisma.withdrawal.findMany({
      where: { guideId: req.user.userId },
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      status: 'success',
      data: { withdrawals }
    });

  } catch (error) {
    console.error('Get withdrawals error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch withdrawals'
    });
  }
});

module.exports = router;