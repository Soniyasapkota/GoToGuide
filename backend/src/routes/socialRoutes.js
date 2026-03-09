const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const socialController = require('../controllers/socialController');

// ═══════════════════════════════════════════════════════════════════════════
// SOCIAL ROUTES - CLEANED (No Stories, No Check-ins)
// ═══════════════════════════════════════════════════════════════════════════

// ─── FOLLOW ──────────────────────────────────────────────────────────────────

router.post('/follow/:userId', authenticate, socialController.followUser);
router.delete('/unfollow/:userId', authenticate, socialController.unfollowUser);
router.get('/follow/stats/:userId', authenticate, socialController.getFollowStats);
router.get('/followers/:userId', authenticate, socialController.getFollowers);
router.get('/following/:userId', authenticate, socialController.getFollowing);
router.get('/suggested-users', authenticate, socialController.getSuggestedUsers);

// ─── POSTS ───────────────────────────────────────────────────────────────────

router.post('/posts', authenticate, socialController.createPost);
router.get('/posts/feed', authenticate, socialController.getNewsFeed);
router.get('/posts/explore', authenticate, socialController.getExploreFeed);
router.get('/posts/user/:userId', authenticate, socialController.getUserPosts);
router.delete('/posts/:postId', authenticate, socialController.deletePost);
router.post('/posts/:postId/report', authenticate, socialController.reportPost);

// ─── REACTIONS & COMMENTS ─────────────────────────────────────────────────────

router.post('/posts/:postId/react', authenticate, socialController.toggleReaction);
router.post('/posts/:postId/comments', authenticate, socialController.addComment);
router.get('/posts/:postId/comments', authenticate, socialController.getComments);
router.delete('/comments/:commentId', authenticate, socialController.deleteComment);

// ─── PROFILE ─────────────────────────────────────────────────────────────────

router.get('/profile/:userId', authenticate, socialController.getPublicProfile);
router.put('/profile/travel', authenticate, socialController.updateTravelProfile);

// ─── MESSAGES ─────────────────────────────────────────────────────────────────

router.get('/messages/conversations', authenticate, socialController.getConversations);
router.get('/messages/unread-count', authenticate, socialController.getUnreadCount);
router.get('/messages/:userId', authenticate, socialController.getDirectMessages);
router.post('/messages', authenticate, socialController.sendDirectMessage);

// ─── SAFETY ───────────────────────────────────────────────────────────────────

router.post('/block/:userId', authenticate, socialController.blockUser);
router.delete('/unblock/:userId', authenticate, socialController.unblockUser);
router.post('/report/:userId', authenticate, socialController.reportUser);

module.exports = router;