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
  sendGuideVerificationNotification
} = require('../utils/emailUtils');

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
    const userRole = role || 'TOURIST';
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
      error: error.message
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

    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { email }
    });

    if (!user) {
      return res.status(401).json({
        status: 'error',
        message: 'Invalid email or password'
      });
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        status: 'error',
        message: 'Invalid email or password'
      });
    }

    // Check email verification
    if (!user.isEmailVerified) {
      return res.status(403).json({
        status: 'error',
        message: 'Please verify your email before logging in',
        requiresEmailVerification: true
      });
    }

    // Generate tokens
    const accessToken = generateAccessToken(user.id, user.role);
    const refreshToken = generateRefreshToken(user.id);

    // Remove password from response
    const { password: _, emailVerificationToken, emailVerificationExpires, ...userWithoutSensitiveData } = user;

    // For guides, check verification status but allow login
    if (user.role === 'GUIDE' && !user.isGuideVerified) {
      const statusMessage = user.guideVerificationStatus === 'PENDING'
        ? 'Your guide account is pending admin approval. Please submit your documents if you haven\'t already.'
        : user.guideVerificationStatus === 'REJECTED'
        ? 'Your guide account application was rejected. Please contact support or resubmit your documents.'
        : 'Your guide account requires admin verification. Please submit your documents.';

      // Return success with tokens but flag that verification is needed
      return res.status(200).json({
        status: 'success',
        message: statusMessage,
        data: {
          user: userWithoutSensitiveData,
          accessToken,
          refreshToken,
          requiresGuideVerification: true,
          guideVerificationStatus: user.guideVerificationStatus
        }
      });
    }

    // Normal successful login
    res.json({
      status: 'success',
      message: 'Login successful',
      data: {
        user: userWithoutSensitiveData,
        accessToken,
        refreshToken
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error logging in',
      error: error.message
    });
  }
};

// @desc    Logout user (client-side token deletion)
// @route   POST /api/auth/logout
// @access  Private
const logout = async (req, res) => {
  try {
    res.json({
      status: 'success',
      message: 'Logout successful. Please delete tokens from client storage.'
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
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({
        status: 'error',
        message: 'Refresh token is required'
      });
    }

    // Verify refresh token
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

module.exports = {
  register,
  verifyEmail,
  resendVerification,
  login,
  logout,
  getMe,
  refreshAccessToken
};