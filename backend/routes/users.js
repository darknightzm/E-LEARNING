const express = require('express');
const multer = require('multer');
const xlsx = require('xlsx');
const User = require('../models/User');
const { authenticate, requireAdmin } = require('../middleware/auth');
const router = express.Router();

// Configure multer for Excel file uploads
const upload = multer({
  dest: 'uploads/',
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
        file.mimetype === 'application/vnd.ms-excel') {
      cb(null, true);
    } else {
      cb(new Error('Only Excel files are allowed'), false);
    }
  }
});

// Get all users (Admin only)
router.get('/', authenticate, requireAdmin, async (req, res) => {
  try {
    const users = await User.find({ role: 'student' })
      .select('-password')
      .populate('enrolledCourses.courseId', 'title');
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching users', error: error.message });
  }
});

// Get user statistics (Admin only)
router.get('/stats', authenticate, requireAdmin, async (req, res) => {
  try {
    const totalUsers = await User.countDocuments({ role: 'student' });
    const activeUsers = await User.countDocuments({ 
      role: 'student',
      'enrolledCourses.0': { $exists: true }
    });
    
    res.json({
      totalUsers,
      activeUsers
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching statistics', error: error.message });
  }
});

// Bulk upload users via Excel (Admin only)
router.post('/bulk-upload', authenticate, requireAdmin, upload.single('excelFile'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const workbook = xlsx.readFile(req.file.path);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = xlsx.utils.sheet_to_json(worksheet);

    const users = [];
    const errors = [];

    for (let i = 0; i < data.length; i++) {
      const row = data[i];
      try {
        // Expected columns: firstName, lastName, email, employeeId, password
        if (!row.firstName || !row.lastName || !row.email || !row.employeeId || !row.password) {
          errors.push(`Row ${i + 2}: Missing required fields`);
          continue;
        }

        // Check if user already exists
        const existingUser = await User.findOne({
          $or: [
            { email: row.email.toLowerCase() },
            { employeeId: row.employeeId }
          ]
        });

        if (existingUser) {
          errors.push(`Row ${i + 2}: User with email ${row.email} or employee ID ${row.employeeId} already exists`);
          continue;
        }

        const user = new User({
          firstName: row.firstName,
          lastName: row.lastName,
          email: row.email.toLowerCase(),
          employeeId: row.employeeId,
          password: row.password,
          role: 'student'
        });

        await user.save();
        users.push({
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          employeeId: user.employeeId
        });
      } catch (error) {
        errors.push(`Row ${i + 2}: ${error.message}`);
      }
    }

    // Clean up uploaded file
    const fs = require('fs');
    fs.unlinkSync(req.file.path);

    res.json({
      message: `Successfully created ${users.length} users`,
      users,
      errors: errors.length > 0 ? errors : undefined
    });
  } catch (error) {
    res.status(500).json({ message: 'Error processing Excel file', error: error.message });
  }
});

// Get user's enrolled courses and progress
router.get('/my-courses', authenticate, async (req, res) => {
  try {
    console.log('🎓 MY-COURSES ENDPOINT CALLED - NEW VERSION');
    
    if (req.user.role === 'admin') {
      return res.status(403).json({ message: 'Admin cannot access student courses' });
    }

    const user = await User.findById(req.user._id)
      .populate('enrolledCourses.courseId')
      .select('-password');
    
    console.log('📚 User enrolled courses:', user.enrolledCourses?.length || 0);
    
    const response = { 
      courses: user.enrolledCourses || [],
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email
      }
    };
    
    console.log('📤 Sending response format:', Object.keys(response));
    res.json(response);
  } catch (error) {
    console.error('❌ My-courses error:', error);
    res.status(500).json({ message: 'Error fetching courses', error: error.message });
  }
});

module.exports = router;