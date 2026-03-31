// backend/src/routes/notificationRoutes.js
const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const notificationController = require('../controllers/notificationController');

// ─── NOTIFICATIONS ────────────────────────────────────────────────────────────

router.get('/', authenticate, notificationController.getNotifications);
router.get('/unread-count', authenticate, notificationController.getUnreadCount);
router.put('/:notificationId/read', authenticate, notificationController.markAsRead);
router.put('/read-all', authenticate, notificationController.markAllAsRead);
router.delete('/:notificationId', authenticate, notificationController.deleteNotification);
router.delete('/read/all', authenticate, notificationController.deleteAllRead);

module.exports = router;