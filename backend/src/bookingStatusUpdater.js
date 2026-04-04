/**
 * bookingStatusUpdater.js
 *
 * Runs every hour and handles two transitions:
 *
 * 1. CONFIRMED + paymentStatus=SUCCEEDED + endDate passed → COMPLETED
 * 2. PENDING + paymentStatus=PENDING + startDate passed by 2+ hours → CANCELLED (no-show)
 *    The 2-hour grace buffer prevents cancelling bookings the moment the server starts
 *    or if there is a minor clock/timezone discrepancy.
 */

const cron = require('node-cron');
const { PrismaClient } = require('@prisma/client');
const { createNotification } = require('./helpers/notificationHelper');

const prisma = new PrismaClient();

async function completeFinishedTours() {
  const now = new Date();
  try {
    const result = await prisma.booking.updateMany({
      where: {
        status: 'CONFIRMED',
        paymentStatus: 'SUCCEEDED',
        endDate: { lte: now }
      },
      data: { status: 'COMPLETED' }
    });
    if (result.count > 0) {
      console.log(`[BookingUpdater] ${result.count} booking(s) moved CONFIRMED → COMPLETED`);
    }
  } catch (error) {
    console.error('[BookingUpdater] Error completing tours:', error);
  }
}

async function cancelNoShows() {
  // Only cancel unpaid bookings whose tour started MORE THAN 2 hours ago
  // The 2-hour buffer prevents false cancellations on server startup
  const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);

  try {
    const noShows = await prisma.booking.findMany({
      where: {
        status: 'PENDING',
        paymentStatus: 'PENDING',
        startDate: { lte: twoHoursAgo }
      },
      include: {
        tour:    { select: { title: true } },
        tourist: { select: { id: true } },
        guide:   { select: { id: true } }
      }
    });

    for (const booking of noShows) {
      await prisma.booking.update({
        where: { id: booking.id },
        data: {
          status: 'CANCELLED',
          cancellationReason: 'Auto-cancelled: payment not completed before tour start',
          cancelledAt: new Date(),
          refundAmount: 0
        }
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

    if (noShows.length > 0) {
      console.log(`[BookingUpdater] ${noShows.length} unpaid booking(s) auto-cancelled (no-show)`);
    }
  } catch (error) {
    console.error('[BookingUpdater] Error cancelling no-shows:', error);
  }
}

async function updateBookingStatuses() {
  await completeFinishedTours();
  await cancelNoShows();
}

function scheduleBookingStatusUpdates() {
  // Run at the top of every hour
  cron.schedule('0 * * * *', async () => {
    console.log('[BookingUpdater] Running scheduled status update...');
    await updateBookingStatuses();
  });

  // On startup: only run the COMPLETED transition, NOT the no-show check.
  // No-show check uses a 2-hour grace buffer so it is safe on the hourly cron,
  // but running it immediately on startup could cancel legitimate bookings
  // if the server restarts during a tour window.
  completeFinishedTours();

  console.log('[BookingUpdater] Booking status updater initialized (runs every hour)');
}

module.exports = { scheduleBookingStatusUpdates, updateBookingStatuses };