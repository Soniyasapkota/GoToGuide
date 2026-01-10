const express = require('express');
const router = express.Router();
const {
  register,
  verifyEmail,
  resendVerification,
  login,
  logout,
  getMe,
  refreshAccessToken
} = require('../controllers/authController');
const { authenticate, authenticateWithoutVerification } = require('../middleware/auth');
const {
  registerValidation,
  loginValidation
} = require('../middleware/validation');

// Public routes
router.post('/register', registerValidation, register);
router.post('/login', loginValidation, login);
router.get('/verify-email/:token', verifyEmail);
router.post('/resend-verification', resendVerification);
router.post('/refresh-token', refreshAccessToken);

// Protected routes (requires email verification and guide approval if applicable)
router.post('/logout', authenticate, logout);
router.get('/me', authenticateWithoutVerification, getMe); // Allow access even without full verification

module.exports = router;