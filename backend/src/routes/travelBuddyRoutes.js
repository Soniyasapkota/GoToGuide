const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const {
  createTripGroup,
  getAllTripGroups,
  getTripGroupById,
  updateTripGroup,
  deleteTripGroup,
  joinTripGroup,
  leaveTripGroup,
  approveMember,
  rejectMember,
  getMyTripGroups,
  searchTripGroups,
  getGroupMessages,
  sendGroupMessage,
  findMatchingBuddies,
  sendBuddyRequest,
  respondToBuddyRequest,
  getMyBuddyRequests,
  blockUser,
  unblockUser,
  reportUser,
  updateTravelProfile
} = require('../controllers/travelBuddyController');

// Trip Groups
router.post('/groups', authenticate, createTripGroup);
router.get('/groups', authenticate, getAllTripGroups);
router.get('/groups/my', authenticate, getMyTripGroups);
router.get('/groups/search', authenticate, searchTripGroups);
router.get('/groups/:groupId', authenticate, getTripGroupById);
router.put('/groups/:groupId', authenticate, updateTripGroup);
router.delete('/groups/:groupId', authenticate, deleteTripGroup);

// Group Membership
router.post('/groups/:groupId/join', authenticate, joinTripGroup);
router.post('/groups/:groupId/leave', authenticate, leaveTripGroup);
router.put('/groups/:groupId/members/:memberId/approve', authenticate, approveMember);
router.put('/groups/:groupId/members/:memberId/reject', authenticate, rejectMember);

// Group Chat
router.get('/groups/:groupId/messages', authenticate, getGroupMessages);
router.post('/groups/:groupId/messages', authenticate, sendGroupMessage);

// Buddy Matching & Requests
router.get('/match', authenticate, findMatchingBuddies);
router.post('/buddy-request', authenticate, sendBuddyRequest);
router.put('/buddy-request/:requestId/:action', authenticate, respondToBuddyRequest);
router.get('/buddy-requests', authenticate, getMyBuddyRequests);

// Safety
router.post('/block/:userId', authenticate, blockUser);
router.delete('/block/:userId', authenticate, unblockUser);
router.post('/report/:userId', authenticate, reportUser);

// Profile
router.put('/profile', authenticate, updateTravelProfile);

module.exports = router;