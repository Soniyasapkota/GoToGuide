const express = require('express');
const router = express.Router();
const { prisma } = require('../config/database');
const { authenticateWithoutVerification, authorizeRoles } = require('../middleware/auth');
const { upload, getFileUrl } = require('../config/fileStorage');
const { sendDocumentSubmissionConfirmation, sendGuideVerificationNotification } = require('../utils/emailUtils');

// @desc    Update guide documents (with file uploads)
// @route   PUT /api/users/guide-documents
// @access  Private/Guide (without full verification requirement)
router.put(
  '/guide-documents',
  authenticateWithoutVerification,
  authorizeRoles('GUIDE'),
  upload.fields([
    { name: 'license', maxCount: 1 },
    { name: 'certificate', maxCount: 1 },
    { name: 'idProof', maxCount: 1 }
  ]),
  async (req, res) => {
    try {
      const files = req.files;
      const { licenseNumber, certificateDetails, idNumber } = req.body;

      // Check if user is already approved
      if (req.user.isGuideVerified && req.user.guideVerificationStatus === 'APPROVED') {
        return res.status(400).json({
          status: 'error',
          message: 'Your account is already approved'
        });
      }

      if (!files || (!files.license && !files.certificate && !files.idProof)) {
        return res.status(400).json({
          status: 'error',
          message: 'Please upload at least one document (license, certificate, or ID proof)'
        });
      }

      const uploadedDocuments = [];

      // Process license document
      if (files.license) {
        const file = files.license[0];
        uploadedDocuments.push({
          type: 'license',
          url: getFileUrl(file.path),
          filename: file.filename,
          path: file.path,
          mimetype: file.mimetype,
          size: file.size,
          number: licenseNumber || '',
          uploadedAt: new Date().toISOString()
        });
      }

      // Process certificate document
      if (files.certificate) {
        const file = files.certificate[0];
        uploadedDocuments.push({
          type: 'certificate',
          url: getFileUrl(file.path),
          filename: file.filename,
          path: file.path,
          mimetype: file.mimetype,
          size: file.size,
          details: certificateDetails || '',
          uploadedAt: new Date().toISOString()
        });
      }

      // Process ID proof document
      if (files.idProof) {
        const file = files.idProof[0];
        uploadedDocuments.push({
          type: 'idProof',
          url: getFileUrl(file.path),
          filename: file.filename,
          path: file.path,
          mimetype: file.mimetype,
          size: file.size,
          number: idNumber || '',
          uploadedAt: new Date().toISOString()
        });
      }

      // Store as JSON strings in the array
      const documentStrings = uploadedDocuments.map(doc => JSON.stringify(doc));

      // Update user with documents and set status to PENDING
      const updatedUser = await prisma.user.update({
        where: { id: req.user.id },
        data: {
          guideDocuments: documentStrings,
          guideVerificationStatus: 'PENDING',
          isGuideVerified: false
        },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          guideDocuments: true,
          isGuideVerified: true,
          guideVerificationStatus: true,
          createdAt: true
        }
      });

      // Send confirmation email to guide
      try {
        await sendDocumentSubmissionConfirmation(updatedUser.email, updatedUser.name);
      } catch (emailError) {
        console.error('Failed to send confirmation email:', emailError);
        // Don't fail the request if email fails
      }

      // Notify admin about new document submission
      try {
        await sendGuideVerificationNotification(updatedUser.name, updatedUser.email);
      } catch (emailError) {
        console.error('Failed to send admin notification:', emailError);
        // Don't fail the request if email fails
      }

      res.json({
        status: 'success',
        message: 'Documents uploaded successfully! Your application is now under review by our admin team.',
        data: { 
          user: updatedUser,
          documentsCount: uploadedDocuments.length
        }
      });
    } catch (error) {
      console.error('Upload guide documents error:', error);
      res.status(500).json({
        status: 'error',
        message: 'Error uploading documents',
        error: error.message
      });
    }
  }
);

// @desc    Get guide verification status
// @route   GET /api/users/verification-status
// @access  Private/Guide
router.get(
  '/verification-status',
  authenticateWithoutVerification,
  authorizeRoles('GUIDE'),
  async (req, res) => {
    try {
      const user = await prisma.user.findUnique({
        where: { id: req.user.id },
        select: {
          id: true,
          name: true,
          email: true,
          isGuideVerified: true,
          guideVerificationStatus: true,
          guideDocuments: true,
          createdAt: true
        }
      });

      if (!user) {
        return res.status(404).json({
          status: 'error',
          message: 'User not found'
        });
      }

      // Parse documents to get count and basic info
      let documentsInfo = [];
      if (user.guideDocuments && user.guideDocuments.length > 0) {
        documentsInfo = user.guideDocuments.map(docStr => {
          try {
            const doc = JSON.parse(docStr);
            return {
              type: doc.type,
              filename: doc.filename,
              uploadedAt: doc.uploadedAt
            };
          } catch {
            return null;
          }
        }).filter(Boolean);
      }

      res.json({
        status: 'success',
        data: {
          verificationStatus: user.guideVerificationStatus,
          isVerified: user.isGuideVerified,
          hasSubmittedDocuments: documentsInfo.length > 0,
          documentsCount: documentsInfo.length,
          documents: documentsInfo
        }
      });
    } catch (error) {
      console.error('Get verification status error:', error);
      res.status(500).json({
        status: 'error',
        message: 'Error fetching verification status',
        error: error.message
      });
    }
  }
);

// @desc    Resubmit documents after rejection
// @route   PUT /api/users/resubmit-documents
// @access  Private/Guide
router.put(
  '/resubmit-documents',
  authenticateWithoutVerification,
  authorizeRoles('GUIDE'),
  upload.fields([
    { name: 'license', maxCount: 1 },
    { name: 'certificate', maxCount: 1 },
    { name: 'idProof', maxCount: 1 }
  ]),
  async (req, res) => {
    try {
      const files = req.files;
      const { licenseNumber, certificateDetails, idNumber } = req.body;

      // Check if user was rejected
      if (req.user.guideVerificationStatus !== 'REJECTED') {
        return res.status(400).json({
          status: 'error',
          message: 'You can only resubmit documents if your application was rejected'
        });
      }

      if (!files || (!files.license && !files.certificate && !files.idProof)) {
        return res.status(400).json({
          status: 'error',
          message: 'Please upload at least one document'
        });
      }

      const uploadedDocuments = [];

      // Process documents (same as initial submission)
      if (files.license) {
        const file = files.license[0];
        uploadedDocuments.push({
          type: 'license',
          url: getFileUrl(file.path),
          filename: file.filename,
          path: file.path,
          mimetype: file.mimetype,
          size: file.size,
          number: licenseNumber || '',
          uploadedAt: new Date().toISOString(),
          resubmission: true
        });
      }

      if (files.certificate) {
        const file = files.certificate[0];
        uploadedDocuments.push({
          type: 'certificate',
          url: getFileUrl(file.path),
          filename: file.filename,
          path: file.path,
          mimetype: file.mimetype,
          size: file.size,
          details: certificateDetails || '',
          uploadedAt: new Date().toISOString(),
          resubmission: true
        });
      }

      if (files.idProof) {
        const file = files.idProof[0];
        uploadedDocuments.push({
          type: 'idProof',
          url: getFileUrl(file.path),
          filename: file.filename,
          path: file.path,
          mimetype: file.mimetype,
          size: file.size,
          number: idNumber || '',
          uploadedAt: new Date().toISOString(),
          resubmission: true
        });
      }

      const documentStrings = uploadedDocuments.map(doc => JSON.stringify(doc));

      // Update user - reset to PENDING status
      const updatedUser = await prisma.user.update({
        where: { id: req.user.id },
        data: {
          guideDocuments: documentStrings,
          guideVerificationStatus: 'PENDING',
          isGuideVerified: false
        },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          guideDocuments: true,
          isGuideVerified: true,
          guideVerificationStatus: true
        }
      });

      // Send confirmation and admin notification
      try {
        await sendDocumentSubmissionConfirmation(updatedUser.email, updatedUser.name);
        await sendGuideVerificationNotification(updatedUser.name, updatedUser.email);
      } catch (emailError) {
        console.error('Failed to send emails:', emailError);
      }

      res.json({
        status: 'success',
        message: 'Documents resubmitted successfully! Your application is under review.',
        data: { 
          user: updatedUser,
          documentsCount: uploadedDocuments.length
        }
      });
    } catch (error) {
      console.error('Resubmit documents error:', error);
      res.status(500).json({
        status: 'error',
        message: 'Error resubmitting documents',
        error: error.message
      });
    }
  }
);

router.get('/guide/:guideId', async (req, res) => {
  try {
    const { guideId } = req.params;

    const guide = await prisma.user.findUnique({
      where: { 
        id: guideId,
        role: 'GUIDE'
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        phone: true,
        profileImage: true,
        isGuideVerified: true,
        guideVerificationStatus: true,
        createdAt: true,
        // You can add aggregate data for stats
        guideTours: {
          select: {
            id: true,
            title: true
          }
        }
      }
    });

    if (!guide) {
      return res.status(404).json({
        status: 'error',
        message: 'Guide not found'
      });
    }

    // Calculate guide stats
    const stats = {
      totalTours: guide.guideTours.length,
      averageRating: 5.0, // You can calculate this from reviews
      totalReviews: 0 // You can count from reviews table
    };

    // Remove guideTours from response and add stats
    const { guideTours, ...guideData } = guide;

    res.json({
      status: 'success',
      data: {
        guide: {
          ...guideData,
          ...stats
        }
      }
    });
  } catch (error) {
    console.error('Get guide profile error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error fetching guide profile',
      error: error.message
    });
  }
});

module.exports = router;