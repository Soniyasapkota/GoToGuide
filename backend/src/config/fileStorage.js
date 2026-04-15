const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

// Create uploads directories if they don't exist
const uploadDirs = {
  guideDocuments: path.join(__dirname, '..', 'uploads', 'guide-documents'),
  profileImages: path.join(__dirname, '..', 'uploads', 'profile-images')
};

Object.values(uploadDirs).forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// Configure storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let destinationDir;
    
    // Determine destination based on fieldname
    if (file.fieldname === 'profileImage') {
      destinationDir = uploadDirs.profileImages;
    } else if (['license', 'certificate', 'idProof'].includes(file.fieldname)) {
      // Guide documents
      let subfolder = 'others';
      if (file.fieldname === 'license') subfolder = 'licenses';
      else if (file.fieldname === 'certificate') subfolder = 'certificates';
      else if (file.fieldname === 'idProof') subfolder = 'id-proofs';
      
      destinationDir = path.join(uploadDirs.guideDocuments, subfolder);
      if (!fs.existsSync(destinationDir)) {
        fs.mkdirSync(destinationDir, { recursive: true });
      }
    } else {
      destinationDir = uploadDirs.guideDocuments;
    }
    
    cb(null, destinationDir);
  },
  filename: (req, file, cb) => {
    // Generate unique filename: timestamp-randomhash-originalname
    const uniqueSuffix = Date.now() + '-' + crypto.randomBytes(6).toString('hex');
    const ext = path.extname(file.originalname);
    const nameWithoutExt = path.basename(file.originalname, ext);
    cb(null, `${uniqueSuffix}-${nameWithoutExt}${ext}`);
  }
});

// File filter
const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (file.fieldname === 'profileImage') {
    const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png'];
    const allowedExts = ['.jpg', '.jpeg', '.png'];
    if (allowedMimes.includes(file.mimetype) && allowedExts.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only .jpg, .jpeg, .png images are allowed for profile pictures!'), false);
    }
  } else {
    const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
    const allowedExts = ['.jpg', '.jpeg', '.png', '.pdf'];
    if (allowedMimes.includes(file.mimetype) && allowedExts.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only .jpg, .jpeg, .png and .pdf files are allowed!'), false);
    }
  }
};

// Configure multer
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: fileFilter
});

// Helper function to get file URL
const getFileUrl = (filePath) => {
  // Remove the uploads directory part and create URL
  const relativePath = filePath.replace(/\\/g, '/').split('uploads/')[1];
  
  // Return full URL with backend host
  const backendUrl = process.env.BACKEND_URL || 'http://localhost:4000';
  return `${backendUrl}/uploads/${relativePath}`;
};

// Helper function to delete file
const deleteFile = (filePath) => {
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      return true;
    }
    return false;
  } catch (error) {
    console.error('Error deleting file:', error);
    return false;
  }
};

module.exports = {
  upload,
  getFileUrl,
  deleteFile
};