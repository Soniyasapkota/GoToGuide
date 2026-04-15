// backend/src/helpers/notificationHelper.js
const { prisma } = require('../config/database');
const { getIO } = require('../config/socket');

/**
 * Create and send notification
 * @param {String} userId - Who receives the notification
 * @param {String} type - Notification type from enum
 * @param {String} title - Notification title
 * @param {String} message - Notification message
 * @param {String} link - Optional URL to navigate to
 * @param {String} actorId - Optional ID of user who triggered notification
 * @param {Object} metadata - Optional extra data
 */
const createNotification = async (userId, type, title, message, link = null, actorId = null, metadata = null) => {
  try {
    // Don't notify yourself
    if (userId === actorId) return null;

    const notification = await prisma.notification.create({
      data: {
        userId,
        actorId,
        type,
        title,
        message,
        link,
        metadata
      },
      include: {
        actor: {
          select: {
            id: true,
            name: true,
            profileImage: true
          }
        }
      }
    });

    // Send real-time via socket
    try {
      const io = getIO();
      io.to(`user:${userId}`).emit('notification:new', notification);
    } catch (socketError) {
      console.error('Socket emit error:', socketError);
      // Don't throw - notification is saved in DB
    }

    return notification;
  } catch (error) {
    console.error('Create notification error:', error);
    throw error;
  }
};

/**
 * Notify all tourists about new tour
 */
const notifyAllTourists = async (type, title, message, link, actorId, metadata) => {
  try {
    // Get all tourists
    const tourists = await prisma.user.findMany({
      where: { role: 'TOURIST' },
      select: { id: true }
    });

    // Create notifications for all tourists
    const notifications = await Promise.all(
      tourists.map(tourist =>
        createNotification(
          tourist.id,
          type,
          title,
          message,
          link,
          actorId,
          metadata
        )
      )
    );

    return notifications;
  } catch (error) {
    console.error('Notify all tourists error:', error);
    throw error;
  }
};

module.exports = {
  createNotification,
  notifyAllTourists
};