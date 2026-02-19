const bcrypt = require('bcryptjs');
const { prisma } = require('../config/database');
const { getFileUrl, deleteFile } = require('../config/fileStorage');
const path = require('path');
const fs = require('fs');

// @desc    Get user profile
// @route   GET /api/profile
// @access  Private
const getProfile = async (req, res) => {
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
        // ✅ ADD ALL TRAVEL FIELDS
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

    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found'
      });
    }

     // ✅ ADD THIS LOG TO VERIFY
    console.log('📤 Sending user profile:', {
      id: user.id,
      name: user.name,
      hasBio: !!user.bio,
      interestsCount: user.interests?.length || 0,
      hasTravelStyle: !!user.travelStyle
    });

    res.json({
      status: 'success',
      data: { user }
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error fetching profile',
      error: error.message
    });
  }
};

// @desc    Update user profile
// @route   PUT /api/profile
// @access  Private
const updateProfile = async (req, res) => {
  try {
    const { name, phone } = req.body;

    // Validate input
    if (!name || name.trim().length === 0) {
      return res.status(400).json({
        status: 'error',
        message: 'Name is required'
      });
    }

    // ✅ FIX: Only update name and phone, KEEP travel fields intact
    const updatedUser = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        name: name.trim(),
        phone: phone || null
        // ✅ DO NOT set other fields to null - they will be preserved
      },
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
        // ✅ ADD TRAVEL FIELDS TO SELECT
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
      message: 'Profile updated successfully',
      data: { user: updatedUser }
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error updating profile',
      error: error.message
    });
  }
};

// @desc    Upload profile picture
// @route   POST /api/profile/picture
// @access  Private
const uploadProfilePicture = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        status: 'error',
        message: 'Please upload an image'
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.id }
    });

    // Delete old profile picture if exists
    if (user.profileImage) {
      const oldImagePath = user.profileImage.split('/uploads/')[1];
      if (oldImagePath) {
        const fullPath = path.join(__dirname, '..', 'uploads', oldImagePath);
        deleteFile(fullPath);
      }
    }

    // Get new image URL
    const imageUrl = getFileUrl(req.file.path);

    // Update user with new profile picture
    const updatedUser = await prisma.user.update({
      where: { id: req.user.id },
      data: { profileImage: imageUrl },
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
        // ✅ ADD TRAVEL FIELDS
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
      message: 'Profile picture uploaded successfully',
      data: { user: updatedUser }
    });
  } catch (error) {
    console.error('Upload profile picture error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error uploading profile picture',
      error: error.message
    });
  }
};


// @desc    Delete profile picture
// @route   DELETE /api/profile/picture
// @access  Private
const deleteProfilePicture = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id }
    });

    if (!user.profileImage) {
      return res.status(400).json({
        status: 'error',
        message: 'No profile picture to delete'
      });
    }

    // Delete the file
    const imagePath = user.profileImage.split('/uploads/')[1];
    if (imagePath) {
      const fullPath = path.join(__dirname, '..', 'uploads', imagePath);
      deleteFile(fullPath);
    }

    // Update user
    const updatedUser = await prisma.user.update({
      where: { id: req.user.id },
      data: { profileImage: null },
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
        // ✅ ADD TRAVEL FIELDS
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
      message: 'Profile picture deleted successfully',
      data: { user: updatedUser }
    });
  } catch (error) {
    console.error('Delete profile picture error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error deleting profile picture',
      error: error.message
    });
  }
};
// @desc    Change password
// @route   PUT /api/profile/password
// @access  Private
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    // Validation
    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({
        status: 'error',
        message: 'Please provide all required fields'
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        status: 'error',
        message: 'New passwords do not match'
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        status: 'error',
        message: 'New password must be at least 6 characters long'
      });
    }

    // Get user with password
    const user = await prisma.user.findUnique({
      where: { id: req.user.id }
    });

    // Verify current password
    const isPasswordValid = await bcrypt.compare(currentPassword, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        status: 'error',
        message: 'Current password is incorrect'
      });
    }

    // Hash new password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    // Update password
    await prisma.user.update({
      where: { id: req.user.id },
      data: { password: hashedPassword }
    });

    res.json({
      status: 'success',
      message: 'Password changed successfully'
    });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error changing password',
      error: error.message
    });
  }
};

module.exports = {
  getProfile,
  updateProfile,
  uploadProfilePicture,
  deleteProfilePicture,
  changePassword
};