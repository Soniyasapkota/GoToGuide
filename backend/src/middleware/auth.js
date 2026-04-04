const { verifyAccessToken } = require('../utils/jwtutils');
const { prisma } = require('../config/database');

// Standard authentication - requires email and guide verification
const authenticate = async (req, res, next) => {
  try {
    // Get token from header
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        status: 'error',
        message: 'No token provided. Authorization denied.'
      });
    }

    const token = authHeader.split(' ')[1];

    // Verify token
    const decoded = verifyAccessToken(token);

    // Get user from database
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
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

        bio: true,
        interests: true,
        travelStyle: true,
        budgetRange: true,
        languagesSpoken: true,
        gender: true,
        dateOfBirth: true,
        city: true,
        country: true,
        isSuspended: true,
        suspendReason: true,
      }
    });

    if (!user) {
      return res.status(401).json({
        status: 'error',
        message: 'User not found. Authorization denied.'
      });
    }

    // Check if user is suspended
    if (user.isSuspended) {
      return res.status(403).json({
        status: 'error',
        message: `Your account has been suspended. ${user.suspendReason ? `Reason: ${user.suspendReason}` : 'Please contact support.'}`,
        isSuspended: true
      });
    }

    // Check if email is verified
    if (!user.isEmailVerified) {
      return res.status(403).json({
        status: 'error',
        message: 'Please verify your email to access this resource.',
        requiresEmailVerification: true
      });
    }

    // Check guide verification (only for guides accessing protected resources)
    if (user.role === 'GUIDE' && !user.isGuideVerified) {
      return res.status(403).json({
        status: 'error',
        message: 'Your guide account is pending admin approval.',
        guideVerificationStatus: user.guideVerificationStatus,
        requiresGuideVerification: true
      });
    }

    // Attach user to request
    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      status: 'error',
      message: 'Invalid token. Authorization denied.',
      error: error.message
    });
  }
};

const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        status: 'error',
        message: `Role '${req.user.role}' is not authorized to access this resource`
      });
    }
    next();
  };
};

// Middleware to allow access even without guide verification 
// (for specific routes like document upload, profile view)
const authenticateWithoutVerification = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        status: 'error',
        message: 'No token provided. Authorization denied.'
      });
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyAccessToken(token);

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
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
        guideDocuments: true
      }
    });

    if (!user) {
      return res.status(401).json({
        status: 'error',
        message: 'User not found. Authorization denied.'
      });
    }

    // Still require email verification
    if (!user.isEmailVerified) {
      return res.status(403).json({
        status: 'error',
        message: 'Please verify your email first.',
        requiresEmailVerification: true
      });
    }

    // Don't check guide verification - allow access
    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      status: 'error',
      message: 'Invalid token. Authorization denied.',
      error: error.message
    });
  }
};

// Middleware for routes that require only basic authentication
const authenticateBasic = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        status: 'error',
        message: 'No token provided. Authorization denied.'
      });
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyAccessToken(token);

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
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
        guideDocuments: true
      }
    });

    if (!user) {
      return res.status(401).json({
        status: 'error',
        message: 'User not found. Authorization denied.'
      });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      status: 'error',
      message: 'Invalid token. Authorization denied.',
      error: error.message
    });
  }
};

module.exports = { 
  authenticate, 
  authorizeRoles,
  authenticateWithoutVerification,
  authenticateBasic
};