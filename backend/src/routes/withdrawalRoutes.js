const express = require('express');
const router  = express.Router();
const { PrismaClient } = require('@prisma/client');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const { createNotification } = require('../helpers/notificationHelper');
const axios = require('axios');
const { sendPayPalPayout } = require('../utils/paypalUtils');

const prisma = new PrismaClient();

// ── USD → NPR rate (same cached helper as khaltiRoutes) ──────────────────────
const FALLBACK_RATE = 135;
let _rateCache = { rate: FALLBACK_RATE, fetchedAt: 0 };
async function getUsdToNprRate() {
  if (Date.now() - _rateCache.fetchedAt < 60 * 60 * 1000) return _rateCache.rate;
  try {
    const res  = await axios.get('https://open.er-api.com/v6/latest/USD', { timeout: 5000 });
    const rate = res.data?.rates?.NPR;
    if (rate && rate > 0) { _rateCache = { rate, fetchedAt: Date.now() }; return rate; }
  } catch { /* use cached */ }
  return _rateCache.rate;
}

// ── Shared earnings helper ────────────────────────────────────────────────────
const computeEarnings = async (guideId) => {
  const bookings = await prisma.booking.findMany({
    where: { guideId, status: { in: ['CONFIRMED', 'COMPLETED'] }, paymentStatus: 'SUCCEEDED' },
  });
  const totalEarnings = bookings.reduce((s, b) => s + parseFloat(b.guideEarnings || 0), 0);

  const withdrawals = await prisma.withdrawal.findMany({
    where: { guideId, status: { in: ['APPROVED', 'COMPLETED'] } },
  });
  const totalWithdrawn = withdrawals.reduce((s, w) => s + parseFloat(w.amount || 0), 0);

  const fineRecords = await prisma.adminRevenue.findMany({
    where: { source: 'guide_cancellation_fine', booking: { guideId } },
    include: { booking: { select: { id: true } } }
  });
  const totalFines = fineRecords.reduce((s, f) => s + Math.abs(parseFloat(f.amount || 0)), 0);

  const rate = await getUsdToNprRate();

  return {
    totalEarnings,
    totalWithdrawn,
    totalFines,
    fineRecords,
    availableBalance: Math.max(0, totalEarnings - totalWithdrawn - totalFines),
    bookings: bookings.length,
    exchangeRate: rate,
  };
};

// ── GET /api/withdrawals/earnings ────────────────────────────────────────────
router.get('/earnings', authenticate, authorizeRoles('GUIDE'), async (req, res) => {
  try {
    const summary = await computeEarnings(req.user.id);
    res.json({ status: 'success', data: summary });
  } catch (error) {
    console.error('Get earnings error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to fetch earnings' });
  }
});

// ── POST /api/withdrawals/request ────────────────────────────────────────────
router.post('/request', authenticate, authorizeRoles('GUIDE'), async (req, res) => {
  try {
    const guideId = req.user.id;
    const {
      amount, withdrawalMethod,
      // bank fields
      accountName, accountNumber, bankName, swiftCode,
      // paypal
      paypalEmail,
      // khalti
      khaltiId, khaltiAccountName
    } = req.body;

    const parsedAmount = parseFloat(amount);
    if (!parsedAmount || parsedAmount <= 0) {
      return res.status(400).json({ status: 'error', message: 'Invalid amount' });
    }

    const method = withdrawalMethod || 'bank';
    if (!['bank', 'paypal', 'khalti'].includes(method)) {
      return res.status(400).json({ status: 'error', message: 'Invalid withdrawal method' });
    }

    // Validate method-specific fields
    if (method === 'paypal' && !paypalEmail) {
      return res.status(400).json({ status: 'error', message: 'PayPal email is required' });
    }
    if (method === 'khalti' && !khaltiId) {
      return res.status(400).json({ status: 'error', message: 'Khalti ID is required' });
    }
    if (method === 'bank' && (!accountName || !accountNumber || !bankName)) {
      return res.status(400).json({ status: 'error', message: 'Bank account details are required' });
    }

    const { availableBalance, exchangeRate } = await computeEarnings(guideId);
    if (parsedAmount > availableBalance) {
      return res.status(400).json({
        status: 'error',
        message: `Insufficient balance. Available: $${availableBalance.toFixed(2)}`
      });
    }

    const amountNpr = parsedAmount * exchangeRate;

    // For PayPal — attempt payout immediately in sandbox
    let paypalPayoutId   = null;
    let initialStatus    = 'PENDING';
    let successMessage   = 'Withdrawal request submitted. Admin will review and process within 3–5 business days.';

    if (method === 'paypal') {
      try {
        const payoutResult = await sendPayPalPayout(paypalEmail, parsedAmount, `temp_${Date.now()}`);
        paypalPayoutId = payoutResult?.batch_header?.payout_batch_id || null;
        initialStatus  = 'APPROVED'; // PayPal payout initiated automatically
        successMessage = `PayPal payout of $${parsedAmount.toFixed(2)} initiated! It typically arrives within minutes in sandbox, 1–2 business days in production.`;
      } catch (paypalError) {
        const errDetail = paypalError?.response?.data || paypalError.message;
        console.error('❌ PayPal payout error:', errDetail);
        console.error('👉 If you see AUTHORIZATION_ERROR or 403: Go to developer.paypal.com → Your App → Features → enable "Payouts"');
        // Fall back to manual — don't fail the request
        successMessage = `PayPal payout could not be processed automatically (${paypalError.message}). Your request has been submitted for manual review.`;
      }
    }

    const withdrawal = await prisma.withdrawal.create({
      data: {
        guideId,
        amount:           parsedAmount,
        status:           initialStatus,
        withdrawalMethod: method,
        // bank
        accountName:      method === 'bank' ? accountName : (method === 'khalti' ? khaltiAccountName : null),
        accountNumber:    method === 'bank' ? accountNumber : (method === 'khalti' ? khaltiId : null),
        bankName:         method === 'bank' ? bankName : (method === 'khalti' ? 'Khalti' : 'PayPal'),
        swiftCode:        method === 'bank' ? (swiftCode || null) : null,
        // paypal
        paypalEmail:      method === 'paypal' ? paypalEmail : null,
        paypalPayoutId,
        // khalti
        khaltiId:         method === 'khalti' ? khaltiId : null,
        reviewedAt:       method === 'paypal' && paypalPayoutId ? new Date() : null,
      }
    });

    // Notify guide
    try {
      await createNotification(
        guideId,
        'PAYMENT_SUCCESS',
        method === 'paypal' && paypalPayoutId ? 'Withdrawal Initiated! 💸' : 'Withdrawal Request Submitted',
        method === 'paypal' && paypalPayoutId
          ? `Your PayPal withdrawal of $${parsedAmount.toFixed(2)} (Rs. ${Math.round(amountNpr).toLocaleString()}) has been initiated to ${paypalEmail}.`
          : `Your withdrawal request of $${parsedAmount.toFixed(2)} (Rs. ${Math.round(amountNpr).toLocaleString()}) via ${method === 'khalti' ? 'Khalti' : 'bank transfer'} has been submitted and is under review.`,
        '/guide/earnings',
        null,
        { withdrawalId: withdrawal.id, amount: parsedAmount, method }
      );
    } catch (notifErr) {
      console.error('Notification error:', notifErr);
    }

    res.json({
      status: 'success',
      message: successMessage,
      data: { withdrawal, amountNpr: Math.round(amountNpr), exchangeRate }
    });
  } catch (error) {
    console.error('Withdrawal request error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to create withdrawal request' });
  }
});

// ── GET /api/withdrawals/my-requests ─────────────────────────────────────────
router.get('/my-requests', authenticate, authorizeRoles('GUIDE'), async (req, res) => {
  try {
    const withdrawals = await prisma.withdrawal.findMany({
      where: { guideId: req.user.id },
      orderBy: { createdAt: 'desc' },
    });
    const rate = await getUsdToNprRate();
    res.json({ status: 'success', data: { withdrawals, exchangeRate: rate } });
  } catch (error) {
    console.error('Get withdrawals error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to fetch withdrawals' });
  }
});

// ── GET /api/withdrawals/paypal-test ─────────────────────────────────────────
// DEV ONLY: Test PayPal connectivity and send a tiny $1 payout to verify setup
router.get('/paypal-test', authenticate, authorizeRoles('GUIDE', 'ADMIN'), async (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(403).json({ status: 'error', message: 'Test endpoint not available in production' });
  }
  const { sendPayPalPayout, getPayPalPayoutStatus } = require('../utils/paypalUtils');
  try {
    // Step 1: Auth check
    const axios = require('axios');
    const creds = Buffer.from(`${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_CLIENT_SECRET}`).toString('base64');
    const tokenRes = await axios.post(
      'https://api-m.sandbox.paypal.com/v1/oauth2/token',
      'grant_type=client_credentials',
      { headers: { Authorization: `Basic ${creds}`, 'Content-Type': 'application/x-www-form-urlencoded' } }
    );
    const token = tokenRes.data.access_token;

    res.json({
      status: 'success',
      message: 'PayPal sandbox credentials are valid! Access token obtained.',
      hint: 'Now enable "Payouts" feature on your app at developer.paypal.com, then try POST /api/withdrawals/paypal-test-payout',
      tokenPreview: token.substring(0, 20) + '...',
      env: {
        NODE_ENV: process.env.NODE_ENV,
        PAYPAL_CLIENT_ID: process.env.PAYPAL_CLIENT_ID ? process.env.PAYPAL_CLIENT_ID.substring(0, 8) + '...' : 'NOT SET',
        PAYPAL_CLIENT_SECRET: process.env.PAYPAL_CLIENT_SECRET ? 'SET (hidden)' : 'NOT SET',
      }
    });
  } catch (err) {
    res.status(500).json({
      status: 'error',
      message: 'PayPal auth failed',
      error: err?.response?.data || err.message,
      fix: 'Check PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET in your .env — use Sandbox credentials from developer.paypal.com',
    });
  }
});

// ── POST /api/withdrawals/paypal-test-payout ──────────────────────────────────
// DEV ONLY: Send a real $1 test payout to a sandbox email
// Body: { "email": "your-sandbox-personal-account@example.com" }
router.post('/paypal-test-payout', authenticate, authorizeRoles('GUIDE', 'ADMIN'), async (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(403).json({ status: 'error', message: 'Test endpoint not available in production' });
  }
  const { sendPayPalPayout } = require('../utils/paypalUtils');
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ status: 'error', message: 'Provide body: { "email": "sandbox-personal@example.com" }' });
  }
  try {
    const result = await sendPayPalPayout(email, 1.00, `test_${req.user.id}`);
    res.json({
      status: 'success',
      message: `✅ $1.00 test payout sent to ${email}! Check your sandbox account at sandbox.paypal.com`,
      payoutBatchId: result?.batch_header?.payout_batch_id,
      batchStatus: result?.batch_header?.batch_status,
      checkAt: `https://www.sandbox.paypal.com/mep/dashboard`,
    });
  } catch (err) {
    res.status(500).json({
      status: 'error',
      message: '❌ Payout failed',
      error: err.message,
    });
  }
});
// ─────────────────────────────────────────────────────────────────────────────
// TOURIST REFUND WITHDRAWALS
// Tourists can request their refund balance (from cancelled bookings) to be
// paid out to PayPal, bank, or Khalti — same flow as guide withdrawals.
// ─────────────────────────────────────────────────────────────────────────────

// ── GET /api/withdrawals/my-refund-requests ──────────────────────────────────
// Returns the tourist's refund withdrawal requests
router.get('/my-refund-requests', authenticate, authorizeRoles('TOURIST'), async (req, res) => {
  try {
    const withdrawals = await prisma.touristRefundWithdrawal.findMany({
      where:   { touristId: req.user.id },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ status: 'success', data: { withdrawals } });
  } catch (error) {
    console.error('Get tourist refund withdrawals error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to fetch refund withdrawal requests' });
  }
});

// ── POST /api/withdrawals/tourist-refund-request ─────────────────────────────
// Tourist submits a refund withdrawal request
router.post('/tourist-refund-request', authenticate, authorizeRoles('TOURIST'), async (req, res) => {
  try {
    const touristId = req.user.id;
    const {
      amount, withdrawalMethod,
      paypalEmail,
      accountName, accountNumber, bankName, swiftCode,
      khaltiId, khaltiAccountName,
    } = req.body;

    const parsedAmount = parseFloat(amount);
    if (!parsedAmount || parsedAmount <= 0) {
      return res.status(400).json({ status: 'error', message: 'Invalid amount' });
    }

    const method = withdrawalMethod || 'paypal';
    if (!['paypal', 'bank', 'khalti'].includes(method)) {
      return res.status(400).json({ status: 'error', message: 'Invalid withdrawal method' });
    }
    if (method === 'paypal' && !paypalEmail) {
      return res.status(400).json({ status: 'error', message: 'PayPal email is required' });
    }
    if (method === 'bank' && (!accountName || !accountNumber || !bankName)) {
      return res.status(400).json({ status: 'error', message: 'Bank account details are required' });
    }
    if (method === 'khalti' && !khaltiId) {
      return res.status(400).json({ status: 'error', message: 'Khalti mobile number is required' });
    }

    // Compute available refund balance
    const cancelledBookings = await prisma.booking.findMany({
      where: { touristId, status: 'CANCELLED', refundAmount: { gt: 0 } },
    });
    const totalRefunded = cancelledBookings.reduce((s, b) => s + parseFloat(b.refundAmount || 0), 0);

    const previousWithdrawals = await prisma.touristRefundWithdrawal.findMany({
      where: { touristId, status: { in: ['PENDING', 'APPROVED', 'COMPLETED'] } },
    });
    const totalAlreadyWithdrawn = previousWithdrawals.reduce((s, w) => s + parseFloat(w.amount || 0), 0);

    const availableBalance = Math.max(0, totalRefunded - totalAlreadyWithdrawn);
    if (parsedAmount > availableBalance) {
      return res.status(400).json({
        status: 'error',
        message: `Insufficient refund balance. Available: $${availableBalance.toFixed(2)}`,
      });
    }

    // Attempt automatic PayPal payout
    let paypalPayoutId = null;
    let initialStatus  = 'PENDING';
    let successMessage = 'Refund withdrawal request submitted. Admin will process within 3–5 business days.';

    if (method === 'paypal') {
      try {
        const payoutResult = await sendPayPalPayout(paypalEmail, parsedAmount, `tourist_refund_${touristId}_${Date.now()}`);
        paypalPayoutId = payoutResult?.batch_header?.payout_batch_id || null;
        initialStatus  = 'APPROVED';
        successMessage = `PayPal refund of $${parsedAmount.toFixed(2)} initiated! It should arrive within minutes in sandbox mode.`;
      } catch (paypalErr) {
        const errDetail = paypalErr?.response?.data || paypalErr.message;
        console.error('[Tourist Refund] PayPal payout failed:', errDetail);
        console.error('👉 If you see AUTHORIZATION_ERROR or 403: Go to developer.paypal.com → Your App → Features → enable "Payouts"');
        successMessage = `PayPal payout could not be processed automatically (${paypalErr.message}). Your request has been submitted for manual review.`;
      }
    }

    const withdrawal = await prisma.touristRefundWithdrawal.create({
      data: {
        touristId,
        amount:           parsedAmount,
        status:           initialStatus,
        withdrawalMethod: method,
        paypalEmail:      method === 'paypal' ? paypalEmail : null,
        paypalPayoutId,
        accountName:      method === 'bank' ? accountName : method === 'khalti' ? khaltiAccountName : null,
        accountNumber:    method === 'bank' ? accountNumber : method === 'khalti' ? khaltiId : null,
        bankName:         method === 'bank' ? bankName : method === 'khalti' ? 'Khalti' : 'PayPal',
        swiftCode:        method === 'bank' ? (swiftCode || null) : null,
        khaltiId:         method === 'khalti' ? khaltiId : null,
        reviewedAt:       method === 'paypal' && paypalPayoutId ? new Date() : null,
      },
    });

    try {
      await createNotification(
        touristId,
        'PAYMENT_SUCCESS',
        method === 'paypal' && paypalPayoutId ? 'Refund Withdrawal Initiated!' : 'Refund Withdrawal Submitted',
        method === 'paypal' && paypalPayoutId
          ? `Your refund of $${parsedAmount.toFixed(2)} has been sent to ${paypalEmail} via PayPal.`
          : `Your refund withdrawal request of $${parsedAmount.toFixed(2)} via ${method === 'khalti' ? 'Khalti' : 'bank transfer'} is under review.`,
        '/tourist/refunds',
        null,
        { withdrawalId: withdrawal.id, amount: parsedAmount, method }
      );
    } catch (notifErr) {
      console.error('Notification error:', notifErr);
    }

    res.json({ status: 'success', message: successMessage, data: { withdrawal } });
  } catch (error) {
    console.error('Tourist refund withdrawal error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to submit refund withdrawal request' });
  }
});


// ── DELETE /api/withdrawals/tourist-refund-request/:id ───────────────────────
// Tourist cancels a PENDING refund withdrawal request
router.delete('/tourist-refund-request/:id', authenticate, authorizeRoles('TOURIST'), async (req, res) => {
  try {
    const { id } = req.params;
    const touristId = req.user.id;

    const withdrawal = await prisma.touristRefundWithdrawal.findUnique({ where: { id } });
    if (!withdrawal)
      return res.status(404).json({ status: 'error', message: 'Withdrawal request not found' });
    if (withdrawal.touristId !== touristId)
      return res.status(403).json({ status: 'error', message: 'Not authorized' });
    if (withdrawal.status !== 'PENDING')
      return res.status(400).json({ status: 'error', message: 'Only PENDING requests can be cancelled' });

    await prisma.touristRefundWithdrawal.delete({ where: { id } });
    res.json({ status: 'success', message: 'Withdrawal request cancelled' });
  } catch (error) {
    console.error('Delete tourist withdrawal error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to cancel withdrawal request' });
  }
});



module.exports = router;