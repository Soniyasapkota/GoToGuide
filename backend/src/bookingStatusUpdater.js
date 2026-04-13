/**
 * bookingStatusUpdater.js
 *
 * Scheduled jobs:
 * 1. Every hour  — CONFIRMED + paid + endDate passed → COMPLETED
 * 2. Every hour  — PENDING + unpaid + startDate > 2h ago → CANCELLED (no-show)
 * 3. Every day   — DATA CLEANUP (notifications, expired slots, stale tokens)
 */

const cron = require('node-cron');
const { PrismaClient } = require('@prisma/client');
const { createNotification } = require('./helpers/notificationHelper');

const prisma = new PrismaClient();

// ── 1. Complete finished tours ────────────────────────────────────────────────
async function completeFinishedTours() {
  const now = new Date();
  try {
    const result = await prisma.booking.updateMany({
      where: { status: 'CONFIRMED', paymentStatus: 'SUCCEEDED', endDate: { lte: now } },
      data: { status: 'COMPLETED' }
    });
    if (result.count > 0) console.log(`[BookingUpdater] ${result.count} booking(s) CONFIRMED → COMPLETED`);
  } catch (error) {
    console.error('[BookingUpdater] Error completing tours:', error);
  }
}

// ── 2. Cancel no-shows (unpaid bookings whose tour started > 2h ago) ──────────
async function cancelNoShows() {
  const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);
  try {
    const noShows = await prisma.booking.findMany({
      where: { status: 'PENDING', paymentStatus: 'PENDING', startDate: { lte: twoHoursAgo } },
      include: {
        tour:    { select: { title: true } },
        tourist: { select: { id: true } },
        guide:   { select: { id: true } }
      }
    });

    for (const booking of noShows) {
      await prisma.booking.update({
        where: { id: booking.id },
        data: { status: 'CANCELLED', cancellationReason: 'Auto-cancelled: payment not completed', cancelledAt: new Date(), refundAmount: 0 }
      });
      try {
        await createNotification(
          booking.tourist.id, 'BOOKING_CANCELLED', 'Booking Auto-Cancelled',
          `Your unpaid booking for "${booking.tour.title}" was automatically cancelled because the tour has started.`,
          '/tourist/bookings', null, { bookingId: booking.id }
        );
        await createNotification(
          booking.guide.id, 'BOOKING_CANCELLED', 'Unpaid Booking Cancelled',
          `An unpaid booking for "${booking.tour.title}" was automatically cancelled (tourist did not pay).`,
          '/guide/bookings', null, { bookingId: booking.id }
        );
      } catch (notifErr) {
        console.error('[BookingUpdater] Notification error:', notifErr);
      }
    }

    if (noShows.length > 0) console.log(`[BookingUpdater] ${noShows.length} unpaid booking(s) auto-cancelled (no-show)`);
  } catch (error) {
    console.error('[BookingUpdater] Error cancelling no-shows:', error);
  }
}

// ── 3. DATA CLEANUP ───────────────────────────────────────────────────────────
async function runCleanup() {
  console.log('[Cleanup] Starting daily data cleanup...');
  const now = new Date();

  try {
    // a) Delete READ notifications older than 60 days
    const sixtyDaysAgo = new Date(now - 60 * 24 * 60 * 60 * 1000);
    const deletedNotifs = await prisma.notification.deleteMany({
      where: { isRead: true, createdAt: { lte: sixtyDaysAgo } }
    });
    if (deletedNotifs.count > 0) console.log(`[Cleanup] Deleted ${deletedNotifs.count} old read notifications`);

    // b) Delete UNREAD notifications older than 90 days (very stale)
    const ninetyDaysAgo = new Date(now - 90 * 24 * 60 * 60 * 1000);
    const deletedOldNotifs = await prisma.notification.deleteMany({
      where: { isRead: false, createdAt: { lte: ninetyDaysAgo } }
    });
    if (deletedOldNotifs.count > 0) console.log(`[Cleanup] Deleted ${deletedOldNotifs.count} very old unread notifications`);

    // c) Delete CANCELLED bookings older than 90 days (no financial record needed)
    const cancelledBookings = await prisma.booking.deleteMany({
      where: {
        status: 'CANCELLED',
        paymentStatus: 'PENDING', // never paid — safe to remove
        cancelledAt: { lte: ninetyDaysAgo }
      }
    });
    if (cancelledBookings.count > 0) console.log(`[Cleanup] Deleted ${cancelledBookings.count} old cancelled unpaid bookings`);

    // d) Delete expired TourAvailability slots older than 6 months with no bookings
    const sixMonthsAgo = new Date(now - 180 * 24 * 60 * 60 * 1000);
    const expiredSlots = await prisma.tourAvailability.findMany({
      where: { endDate: { lte: sixMonthsAgo } },
      include: { _count: { select: { bookings: true } } }
    });
    const emptyExpiredSlots = expiredSlots.filter(s => s._count.bookings === 0).map(s => s.id);
    if (emptyExpiredSlots.length > 0) {
      await prisma.tourAvailability.deleteMany({ where: { id: { in: emptyExpiredSlots } } });
      console.log(`[Cleanup] Deleted ${emptyExpiredSlots.length} empty expired availability slots`);
    }

    // e) Delete expired password reset tokens (older than 24h)
    const oneDayAgo = new Date(now - 24 * 60 * 60 * 1000);
    try {
      // Only if the model exists in schema
      const deletedTokens = await prisma.passwordResetToken?.deleteMany({
        where: { expiresAt: { lte: now } }
      });
      if (deletedTokens?.count > 0) console.log(`[Cleanup] Deleted ${deletedTokens.count} expired password reset tokens`);
    } catch (_) { /* model may not exist */ }

    // f) Delete StoryViews older than 30 days (they're just view counters, not critical)
    const thirtyDaysAgo = new Date(now - 30 * 24 * 60 * 60 * 1000);
    try {
      const deletedViews = await prisma.storyView?.deleteMany({
        where: { viewedAt: { lte: thirtyDaysAgo } }
      });
      if (deletedViews?.count > 0) console.log(`[Cleanup] Deleted ${deletedViews.count} old story views`);
    } catch (_) { /* ignore */ }

    console.log('[Cleanup] Daily cleanup complete.');
  } catch (error) {
    console.error('[Cleanup] Error during cleanup:', error);
  }
}

// ── Schedule all jobs ─────────────────────────────────────────────────────────
function scheduleBookingStatusUpdates() {
  // Every hour — booking status transitions
  cron.schedule('0 * * * *', async () => {
    console.log('[BookingUpdater] Running hourly status update...');
    await completeFinishedTours();
    await cancelNoShows();
  });

  // Every day at 3 AM — data cleanup
  cron.schedule('0 3 * * *', async () => {
    console.log('[Cleanup] Running daily cleanup job...');
    await runCleanup();
  });

  // On startup: only complete finished tours (safe); skip no-show check to avoid false cancellations
  completeFinishedTours();

  console.log('[BookingUpdater] Scheduled: status updates (hourly), cleanup (daily 3 AM)');
}

module.exports = { scheduleBookingStatusUpdates, updateBookingStatuses: async () => { await completeFinishedTours(); await cancelNoShows(); } };