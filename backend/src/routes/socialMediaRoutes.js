const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const {
  // Posts
  createPost,
  getNewsFeed,
  getExploreFeed,
  getUserPosts,
  deletePost,
  
  // Reactions
  toggleReaction,
  
  // Comments
  addComment,
  getComments,
  deleteComment,
  
  // Follow
  followUser,
  unfollowUser,
  getFollowStats,
  getFollowers,
  getFollowing,
  
  // Stories
  createStory,
  getStories,
  viewStory,
  
  // Check-ins
  createCheckIn,
  getCheckIns,
  
  // Recommendations
  createRecommendation,
  getRecommendations
} = require('../controllers/socialMediaController');

// Posts
router.post('/posts', authenticate, createPost);
router.get('/feed', authenticate, getNewsFeed);
router.get('/explore', authenticate, getExploreFeed);
router.get('/posts/user/:userId', authenticate, getUserPosts);
router.delete('/posts/:postId', authenticate, deletePost);

// Reactions
router.post('/posts/:postId/react', authenticate, toggleReaction);

// Comments
router.post('/posts/:postId/comments', authenticate, addComment);
router.get('/posts/:postId/comments', authenticate, getComments);
router.delete('/comments/:commentId', authenticate, deleteComment);

// Follow
router.post('/follow/:userId', authenticate, followUser);
router.delete('/follow/:userId', authenticate, unfollowUser);
router.get('/follow/stats/:userId', authenticate, getFollowStats);
router.get('/followers/:userId', authenticate, getFollowers);
router.get('/following/:userId', authenticate, getFollowing);

// Stories
router.post('/stories', authenticate, createStory);
router.get('/stories', authenticate, getStories);
router.post('/stories/:storyId/view', authenticate, viewStory);

// Check-ins
router.post('/checkins', authenticate, createCheckIn);
router.get('/checkins/:userId', authenticate, getCheckIns);

// Recommendations
router.post('/recommendations', authenticate, createRecommendation);
router.get('/recommendations', authenticate, getRecommendations);

module.exports = router;