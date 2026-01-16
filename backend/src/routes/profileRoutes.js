const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { upload } = require('../config/fileStorage');
const {
  getProfile,
  updateProfile,
  uploadProfilePicture,
  deleteProfilePicture,
  changePassword
} = require('../controllers/profileController');

// All routes require authentication
router.use(authenticate);

// @route   GET /api/profile
router.get('/', getProfile);

// @route   PUT /api/profile
router.put('/', updateProfile);

// @route   POST /api/profile/picture
router.post('/picture', upload.single('profileImage'), uploadProfilePicture);

// @route   DELETE /api/profile/picture
router.delete('/picture', deleteProfilePicture);

// @route   PUT /api/profile/password
router.put('/password', changePassword);

module.exports = router;