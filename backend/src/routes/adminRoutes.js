const express = require('express');
const router = express.Router();

// Guide management
const {
  getPendingGuides,
  getAllGuides,
  approveGuide,
  rejectGuide,
  getGuideDetails
} = require('../controllers/adminController');

// Tour management
const {
  getPendingTours,
  getAllToursAdmin,
  approveTour,
  rejectTour,
  getTourDetailsAdmin
} = require('../controllers/adminTourController');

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

// Tour verification routes
router.get('/tours/pending', getPendingTours);
router.get('/tours', getAllToursAdmin);
router.get('/tours/:tourId', getTourDetailsAdmin);
router.put('/tours/:tourId/approve', approveTour);
router.put('/tours/:tourId/reject', rejectTour);

module.exports = router;