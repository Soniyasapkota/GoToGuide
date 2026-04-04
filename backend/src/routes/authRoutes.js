const express = require('express');
const router = express.Router();

const {
  register,
  verifyEmail,
  resendVerification,
  login,
  logout,
  getMe,
  refreshAccessToken,
  forgotPassword,
  resetPassword,
  deleteAccount
} = require('../controllers/authController');

const {
  authenticate,
  authenticateWithoutVerification
} = require('../middleware/auth');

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
router.post('/forgot-password', forgotPassword);
router.post('/reset-password/:token', resetPassword);

// Protected routes
router.post('/logout', authenticate, logout);
router.get('/me', authenticateWithoutVerification, getMe);
router.delete('/delete-account', authenticate, deleteAccount);

module.exports = router;