const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const User = require('../models/User');
const Course = require('../models/Course');
const { authenticate, requireAdmin } = require('../middleware/auth');
const router = express.Router();

// Configure multer for certificate uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = 'uploads/certificates';
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, `certificate-${uniqueSuffix}${path.extname(file.originalname)}`);
  }
});

const upload = multer({
  storage: storage,
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|pdf/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only images and PDF files are allowed'));
    }
  },
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  }
});

// Upload certificate to user (Admin only)
router.post('/upload/:userId/:courseId', authenticate, requireAdmin, upload.single('certificate'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No certificate file uploaded' });
    }

    const { userId, courseId } = req.params;

    // Verify user exists
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Verify course exists
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    // Check if user is enrolled in course
    const enrollment = user.enrolledCourses.find(
      enrollment => enrollment.courseId.toString() === courseId
    );
    
    if (!enrollment) {
      return res.status(400).json({ message: 'User is not enrolled in this course' });
    }

    // Remove existing certificate for this course if any
    user.certificates = user.certificates.filter(
      cert => cert.courseId.toString() !== courseId
    );

    // Add new certificate
    user.certificates.push({
      courseId: courseId,
      filename: req.file.filename,
      uploadedAt: new Date()
    });

    // Mark course as completed
    enrollment.completedAt = new Date();
    enrollment.progress = 100;

    await user.save();

    res.json({ 
      message: 'Certificate uploaded successfully',
      certificate: {
        courseId,
        courseName: course.title,
        filename: req.file.filename,
        uploadedAt: new Date()
      }
    });
  } catch (error) {
    // Delete uploaded file if there was an error
    if (req.file) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ message: 'Error uploading certificate', error: error.message });
  }
});

// Get user's certificates
router.get('/my-certificates', authenticate, async (req, res) => {
  try {
    if (req.user.role === 'admin') {
      return res.status(403).json({ message: 'Admin cannot access student certificates' });
    }

    const user = await User.findById(req.user._id)
      .populate('certificates.courseId', 'title')
      .select('certificates');
    
    res.json(user.certificates);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching certificates', error: error.message });
  }
});

// Download certificate
router.get('/download/:filename', authenticate, (req, res) => {
  try {
    const filename = req.params.filename;
    const filepath = path.join(__dirname, '../uploads/certificates', filename);
    
    // Check if file exists
    if (!fs.existsSync(filepath)) {
      return res.status(404).json({ message: 'Certificate not found' });
    }

    // For students, verify they own this certificate
    if (req.user.role === 'student') {
      User.findById(req.user._id)
        .then(user => {
          const hasCertificate = user.certificates.some(cert => cert.filename === filename);
          if (!hasCertificate) {
            return res.status(403).json({ message: 'Access denied' });
          }
          
          res.download(filepath);
        })
        .catch(error => {
          res.status(500).json({ message: 'Error verifying certificate access' });
        });
    } else {
      // Admin can download any certificate
      res.download(filepath);
    }
  } catch (error) {
    res.status(500).json({ message: 'Error downloading certificate', error: error.message });
  }
});

module.exports = router;