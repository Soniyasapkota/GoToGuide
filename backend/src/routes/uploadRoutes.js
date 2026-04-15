const express = require('express');
const router = express.Router();
const { upload, getFileUrl } = require('../config/fileStorage');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const path = require('path');
const fs = require('fs');

// Create tour-images directory
const tourImagesDir = path.join(__dirname, '..', 'uploads', 'tour-images');
if (!fs.existsSync(tourImagesDir)) {
  fs.mkdirSync(tourImagesDir, { recursive: true });
}

// Configure multer for tour images
const multer = require('multer');
const crypto = require('crypto');

const tourImageStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, tourImagesDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + crypto.randomBytes(6).toString('hex');
    const ext = path.extname(file.originalname);
    cb(null, `tour-${uniqueSuffix}${ext}`);
  }
});

const tourImageUpload = multer({
  storage: tourImageStorage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
   fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    const allowedExts = ['.jpg', '.jpeg', '.png', '.webp'];
    if (allowedMimes.includes(file.mimetype) && allowedExts.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only .jpg, .jpeg, .png, .webp files are allowed!'), false);
    }
  }
});

// @desc    Upload tour images
// @route   POST /api/upload/tour-images
// @access  Private/Guide
router.post(
  '/tour-images',
  authenticate,
  authorizeRoles('GUIDE'),
  tourImageUpload.array('images', 10), // Max 10 images
  (req, res) => {
    try {
      if (!req.files || req.files.length === 0) {
        return res.status(400).json({
          status: 'error',
          message: 'No images uploaded'
        });
      }

      const imageUrls = req.files.map(file => {
        const relativePath = file.path.replace(/\\/g, '/').split('uploads/')[1];
        const backendUrl = process.env.BACKEND_URL || 'http://localhost:4000';
        return `${backendUrl}/uploads/${relativePath}`;
      });

      res.json({
        status: 'success',
        message: 'Images uploaded successfully',
        data: { images: imageUrls }
      });
    } catch (error) {
      console.error('Image upload error:', error);
      res.status(500).json({
        status: 'error',
        message: 'Error uploading images',
        error: error.message
      });
    }
  }
);

module.exports = router;