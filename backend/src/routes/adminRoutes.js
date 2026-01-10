const express = require('express');
const router = express.Router();
const {
  getPendingGuides,
  getAllGuides,
  approveGuide,
  rejectGuide,
  getGuideDetails
} = require('../controllers/adminController');
const { authenticate, authorizeRoles } = require('../middleware/auth');

// All routes require authentication and admin role
router.use(authenticate);
router.use(authorizeRoles('ADMIN'));

// Guide verification routes
router.get('/guides/pending', getPendingGuides);
router.get('/guides', getAllGuides);
router.get('/guides/:guideId', getGuideDetails);
router.put('/guides/:guideId/approve', approveGuide);
router.put('/guides/:guideId/reject', rejectGuide);

module.exports = router;