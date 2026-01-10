const express = require('express');
const router = express.Router();
const { prisma } = require('../config/database');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const { upload, getFileUrl } = require('../config/fileStorage');

// @desc    Update guide documents (with file uploads)
// @route   PUT /api/users/guide-documents
// @access  Private/Guide
router.put(
  '/guide-documents',
  authenticate,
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

      if (!files || (!files.license && !files.certificate && !files.idProof)) {
        return res.status(400).json({
          status: 'error',
          message: 'Please upload at least one document'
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
          number: idNumber || '',
          uploadedAt: new Date().toISOString()
        });
      }

      // Store as JSON strings in the array
      const documentStrings = uploadedDocuments.map(doc => JSON.stringify(doc));

      const updatedUser = await prisma.user.update({
        where: { id: req.user.id },
        data: {
          guideDocuments: documentStrings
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

      res.json({
        status: 'success',
        message: 'Documents uploaded successfully',
        data: { user: updatedUser }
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

module.exports = router;