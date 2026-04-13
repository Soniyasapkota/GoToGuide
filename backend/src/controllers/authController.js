const bcrypt = require('bcryptjs');
const { prisma } = require('../config/database');
const { 
  generateAccessToken, 
  generateRefreshToken,
  verifyRefreshToken 
} = require('../utils/jwtutils');
const {
  generateVerificationToken,
  generateTokenExpiry,
  sendVerificationEmail,
  sendGuideVerificationNotification,
  sendAccountLockedEmail
} = require('../utils/emailUtils');

const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_DURATION_MINUTES = 30;

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const register = async (req, res) => {
  try {
    const { email, password, name, role, phone } = req.body;

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email }
    });

    if (existingUser) {
      return res.status(400).json({
        status: 'error',
        message: 'User with this email already exists'
      });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Generate email verification token
    const emailToken = generateVerificationToken();
    const emailTokenExpiry = generateTokenExpiry();

    // Determine verification requirements based on role
   const allowedRoles = ['TOURIST', 'GUIDE'];
   const userRole = allowedRoles.includes(role) ? role : 'TOURIST';
    const isGuide = userRole === 'GUIDE';

    // Create user data
    const userData = {
      email,
      password: hashedPassword,
      name,
      role: userRole,
      phone: phone || null,
      isEmailVerified: false,
      emailVerificationToken: emailToken,
      emailVerificationExpires: emailTokenExpiry,
      // Guide-specific fields
      isGuideVerified: false,
      guideVerificationStatus: isGuide ? 'PENDING' : null,
      guideDocuments: []
    };

    // Create user
    const user = await prisma.user.create({
      data: userData,
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        phone: true,
        profileImage: true,
        isEmailVerified: true,
        isGuideVerified: true,
        guideVerificationStatus: true,

        // ✅ ADD ALL TRAVEL FIELDS HERE
        bio: true,
        interests: true,
        travelStyle: true,
        budgetRange: true,
        languagesSpoken: true,
        gender: true,
        dateOfBirth: true,
        city: true,
        country: true,
        isProfilePublic: true,
        createdAt: true,
        updatedAt: true
      }
    });

    // Send email verification
    await sendVerificationEmail(email, name, emailToken);

    // If guide, notify admin about verification request
    if (isGuide) {
      await sendGuideVerificationNotification(name, email);
    }

    // Generate tokens (but user needs to verify email first)
    const accessToken = generateAccessToken(user.id, user.role);
    const refreshToken = generateRefreshToken(user.id);

    res.status(201).json({
      status: 'success',
      message: isGuide 
        ? 'Registration successful! Please verify your email. Your guide account will be reviewed by an admin.'
        : 'Registration successful! Please check your email to verify your account.',
      data: {
        user,
        accessToken,
        refreshToken,
        requiresEmailVerification: true,
        requiresGuideVerification: isGuide
      }
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error registering user',
    });
  }
};

// @desc    Verify email address
// @route   GET /api/auth/verify-email/:token
// @access  Public
const verifyEmail = async (req, res) => {
  try {
    const { token } = req.params;

    // Find user with this verification token
    const user = await prisma.user.findUnique({
      where: { emailVerificationToken: token }
    });

    if (!user) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid verification token'
      });
    }

    // Check if token has expired
    if (user.emailVerificationExpires < new Date()) {
      return res.status(400).json({
        status: 'error',
        message: 'Verification token has expired. Please request a new one.'
      });
    }

    // Update user - mark email as verified
    await prisma.user.update({
      where: { id: user.id },
      data: {
        isEmailVerified: true,
        emailVerificationToken: null,
        emailVerificationExpires: null
      }
    });

    res.json({
      status: 'success',
      message: 'Email verified successfully! You can now log in.',
      data: {
        emailVerified: true,
        requiresGuideVerification: user.role === 'GUIDE'
      }
    });
  } catch (error) {
    console.error('Email verification error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error verifying email',
      error: error.message
    });
  }
};

// @desc    Resend email verification
// @route   POST /api/auth/resend-verification
// @access  Public
const resendVerification = async (req, res) => {
  try {
    const { email } = req.body;

    const user = await prisma.user.findUnique({
      where: { email }
    });

    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found'
      });
    }

    if (user.isEmailVerified) {
      return res.status(400).json({
        status: 'error',
        message: 'Email already verified'
      });
    }

    // Generate new verification token
    const emailToken = generateVerificationToken();
    const emailTokenExpiry = generateTokenExpiry();

    await prisma.user.update({
      where: { id: user.id },
      data: {
        emailVerificationToken: emailToken,
        emailVerificationExpires: emailTokenExpiry
      }
    });

    // Send new verification email
    await sendVerificationEmail(email, user.name, emailToken);

    res.json({
      status: 'success',
      message: 'Verification email sent! Please check your inbox.'
    });
  } catch (error) {
    console.error('Resend verification error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error resending verification email',
      error: error.message
    });
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      return res.status(401).json({ status: 'error', message: 'Invalid email or password' });
    }

    // ── Check if account is suspended ────────────────────────────────────────
    if (user.isSuspended) {
      return res.status(403).json({
        status: 'error',
        message: `Your account has been suspended. ${user.suspendReason ? `Reason: ${user.suspendReason}` : ''} Please contact support at support@gotoguide.com.`,
        isSuspended: true,
        suspendReason: user.suspendReason
      });
    }

    // ── Check if account is locked ────────────────────────────────────────────
    if (user.lockedUntil && new Date() < new Date(user.lockedUntil)) {
      const minutesLeft = Math.ceil((new Date(user.lockedUntil) - new Date()) / 60000);
      return res.status(429).json({
        status: 'error',
        message: `Account temporarily locked due to too many failed attempts. Try again in ${minutesLeft} minute${minutesLeft !== 1 ? 's' : ''}.`,
        isLocked: true,
        lockedUntil: user.lockedUntil,
        minutesLeft
      });
    }

    // ── Verify password ───────────────────────────────────────────────────────
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      const newAttempts = (user.loginAttempts || 0) + 1;
      const shouldLock = newAttempts >= MAX_LOGIN_ATTEMPTS;
      const lockedUntil = shouldLock ? new Date(Date.now() + LOCKOUT_DURATION_MINUTES * 60 * 1000) : null;

      await prisma.user.update({
        where: { id: user.id },
        data: { loginAttempts: newAttempts, lockedUntil }
      });

      if (shouldLock) {
        try { await sendAccountLockedEmail(user.email, user.name, LOCKOUT_DURATION_MINUTES); } catch (e) { console.error('Lock email error:', e); }
        return res.status(429).json({
          status: 'error',
          message: `Too many failed attempts. Your account has been locked for ${LOCKOUT_DURATION_MINUTES} minutes. A notification has been sent to ${user.email}.`,
          isLocked: true,
          lockedUntil,
          minutesLeft: LOCKOUT_DURATION_MINUTES
        });
      }

      const attemptsLeft = MAX_LOGIN_ATTEMPTS - newAttempts;
      return res.status(401).json({
        status: 'error',
        message: `Invalid email or password. ${attemptsLeft} attempt${attemptsLeft !== 1 ? 's' : ''} remaining before account is locked.`,
        attemptsLeft
      });
    }

    // ── Reset failed attempts on success ─────────────────────────────────────
    await prisma.user.update({
      where: { id: user.id },
      data: { loginAttempts: 0, lockedUntil: null }
    });

    // ── Check email verification ──────────────────────────────────────────────
    if (!user.isEmailVerified) {
      return res.status(403).json({
        status: 'error',
        message: 'Please verify your email before logging in',
        requiresEmailVerification: true
      });
    }

    const accessToken  = generateAccessToken(user.id, user.role);
    const refreshToken = generateRefreshToken(user.id);
    const { password: _, emailVerificationToken, emailVerificationExpires, loginAttempts, lockedUntil: _l, ...userWithoutSensitiveData } = user;

    if (user.role === 'GUIDE' && !user.isGuideVerified) {
      const statusMessage = user.guideVerificationStatus === 'PENDING'
        ? "Your guide account is pending admin approval."
        : user.guideVerificationStatus === 'REJECTED'
        ? "Your guide account application was rejected. Please contact support or resubmit your documents."
        : "Your guide account requires admin verification.";
      res.cookie('refreshToken', refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000
      });
      return res.status(200).json({
        status: 'success', message: statusMessage,
        data: { user: userWithoutSensitiveData, accessToken, requiresGuideVerification: true, guideVerificationStatus: user.guideVerificationStatus }
      });
    }

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });
    res.json({
      status: 'success', message: 'Login successful',
      data: { user: userWithoutSensitiveData, accessToken }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ status: 'error', message: 'Error logging in' });
  }
};

// @desc    Logout user (client-side token deletion)
// @route   POST /api/auth/logout
// @access  Private
const logout = async (req, res) => {
  try {
    res.clearCookie('refreshToken', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict'
    });
    res.json({
      status: 'success',
      message: 'Logout successful.'
    });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error logging out',
      error: error.message
    });
  }
};

// @desc    Get current logged-in user
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        phone: true,
        profileImage: true,
        isEmailVerified: true,
        isGuideVerified: true,
        guideVerificationStatus: true,
        guideDocuments: true,
       

         bio: true,
        interests: true,
        travelStyle: true,
        budgetRange: true,
        languagesSpoken: true,
        gender: true,
        dateOfBirth: true,
        city: true,
        country: true,
        isProfilePublic: true,
        createdAt: true,
        updatedAt: true
      }
    });

    res.json({
      status: 'success',
      data: { user }
    });
  } catch (error) {
    console.error('Get me error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error fetching user data',
      error: error.message
    });
  }
};

// @desc    Refresh access token
// @route   POST /api/auth/refresh-token
// @access  Public
const refreshAccessToken = async (req, res) => {
  try {
    const refreshToken = req.cookies?.refreshToken;
  if (!refreshToken) {
    return res.status(400).json({
      status: 'error',
      message: 'Refresh token is required'
    });
  }
  const decoded = verifyRefreshToken(refreshToken);
    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId }
    });

    if (!user) {
      return res.status(401).json({
        status: 'error',
        message: 'User not found'
      });
    }

    // Generate new access token
    const newAccessToken = generateAccessToken(user.id, user.role);

    res.json({
      status: 'success',
      data: {
        accessToken: newAccessToken
      }
    });
  } catch (error) {
    console.error('Refresh token error:', error);
    res.status(401).json({
      status: 'error',
      message: 'Invalid or expired refresh token',
      error: error.message
    });
  }
};

// @desc    Forgot password — send reset email
// @route   POST /api/auth/forgot-password
// @access  Public
const crypto = require('crypto');

const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ status: 'error', message: 'Email is required' });
    }

    const user = await prisma.user.findUnique({ where: { email } });

    // Always respond success to prevent email enumeration
    if (!user) {
      return res.json({ status: 'success', message: 'If an account with that email exists, a reset link has been sent.' });
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenExpiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordResetToken: resetToken,
        passwordResetExpires: resetTokenExpiry
      }
    });

    // Send reset email
    const { sendPasswordResetEmail } = require('../utils/emailUtils');
    await sendPasswordResetEmail(user.email, user.name, resetToken);

    res.json({ status: 'success', message: 'If an account with that email exists, a reset link has been sent.' });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ status: 'error', message: 'Error processing request', error: error.message });
  }
};

// @desc    Reset password using token
// @route   POST /api/auth/reset-password/:token
// @access  Public
const resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    if (!password || password.length < 8) {
      return res.status(400).json({ status: 'error', message: 'Password must be at least 8 characters' });
    }

    const user = await prisma.user.findFirst({
      where: {
        passwordResetToken: token,
        passwordResetExpires: { gt: new Date() }
      }
    });

    if (!user) {
      return res.status(400).json({ status: 'error', message: 'Invalid or expired reset token' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        passwordResetToken: null,
        passwordResetExpires: null
      }
    });

    res.json({ status: 'success', message: 'Password reset successfully. You can now log in.' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ status: 'error', message: 'Error resetting password', error: error.message });
  }
};

// @desc    Delete own account
// @route   DELETE /api/auth/delete-account
// @access  Private
const deleteAccount = async (req, res) => {
  try {
    const { password } = req.body;
    const userId = req.user.id;

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return res.status(404).json({ status: 'error', message: 'User not found' });

    // Verify password before deletion
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ status: 'error', message: 'Incorrect password' });
    }

    // For tourists: block if they have ongoing (PENDING/CONFIRMED) bookings
    if (user.role === 'TOURIST') {
      const ongoingBookings = await prisma.booking.count({
        where: {
          touristId: userId,
          status: { in: ['PENDING', 'CONFIRMED'] }
        }
      });
      if (ongoingBookings > 0) {
        return res.status(400).json({
          status: 'error',
          message: 'Cannot delete account while you have ongoing tour bookings. Please complete or cancel them first.'
        });
      }
    }

    // For guides: block if they have ongoing bookings for their tours
    if (user.role === 'GUIDE') {
      const ongoingGuideBookings = await prisma.booking.count({
        where: {
          guideId: userId,
          status: { in: ['PENDING', 'CONFIRMED'] }
        }
      });
      if (ongoingGuideBookings > 0) {
        return res.status(400).json({
          status: 'error',
          message: 'Cannot delete account while you have ongoing tour bookings. Please complete or cancel all active bookings first.'
        });
      }
    }

    // Soft-delete: anonymise and deactivate instead of hard-deleting
    // to preserve booking/review history integrity
    await prisma.user.update({
      where: { id: userId },
      data: {
        email: `deleted_${userId}@deleted.invalid`,
        name: 'Deleted User',
        password: 'DELETED',
        phone: null,
        profileImage: null,
        bio: null,
        isEmailVerified: false,
        isGuideVerified: false,
        guideVerificationStatus: null
      }
    });

    res.json({ status: 'success', message: 'Account deleted successfully.' });
  } catch (error) {
    console.error('Delete account error:', error);
    res.status(500).json({ status: 'error', message: 'Error deleting account', error: error.message });
  }
};

module.exports = {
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
};