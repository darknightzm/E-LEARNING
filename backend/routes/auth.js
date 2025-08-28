const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { authenticate } = require('../middleware/auth');
const router = express.Router();

// Login route
router.post('/login', async (req, res) => {
  console.log('🔐 LOGIN ATTEMPT RECEIVED');
  console.log('Request body:', req.body);
  console.log('Admin email from env:', process.env.ADMIN_EMAIL);
  console.log('Admin password exists:', !!process.env.ADMIN_PASSWORD);
  
  try {
    const { email, password } = req.body;

    console.log(`📧 Attempting login for: ${email}`);

    // Check if it's admin login using environment variables
    if (email === process.env.ADMIN_EMAIL) {
      console.log('🔑 Admin email match detected');
      
      if (password === process.env.ADMIN_PASSWORD) {
        console.log('✅ Admin password verified');
        
        const token = jwt.sign(
          { id: 'admin', email: process.env.ADMIN_EMAIL, role: 'admin' },
          process.env.JWT_SECRET,
          { expiresIn: '24h' }
        );
        
        console.log('🎟️ JWT token generated for admin');
        
        return res.json({
          token,
          user: {
            id: 'admin',
            email: process.env.ADMIN_EMAIL,
            role: 'admin',
            firstName: 'Admin',
            lastName: 'User'
          }
        });
      } else {
        console.log('❌ Admin password mismatch');
        console.log('Expected:', process.env.ADMIN_PASSWORD);
        console.log('Received:', password);
        return res.status(401).json({ message: 'Invalid admin password' });
      }
    }

    console.log('👤 Checking for student login in database');

    // Check for student login in database
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      console.log('❌ User not found in database');
      return res.status(401).json({ message: 'User not found in database. Please contact admin.' });
    }

    console.log('👤 User found, checking password');
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      console.log('❌ Student password invalid');
      return res.status(401).json({ message: 'Invalid password for student account' });
    }

    console.log('✅ Student password verified');
    const token = jwt.sign(
      { id: user._id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    console.log('🎟️ JWT token generated for student');

    res.json({
      token,
      user: {
        id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role
      }
    });
  } catch (error) {
    console.error('🚨 LOGIN ERROR:', error);
    console.error('Error details:', {
      name: error.name,
      message: error.message,
      stack: error.stack
    });
    res.status(500).json({ 
      message: 'Internal server error',
      error: error.message 
    });
  }
});

// Get current user
router.get('/me', authenticate, (req, res) => {
  res.json({
    user: {
      id: req.user.id || req.user._id,
      email: req.user.email,
      firstName: req.user.firstName,
      lastName: req.user.lastName,
      role: req.user.role
    }
  });
});

module.exports = router;