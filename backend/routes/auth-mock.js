const express = require('express');
const jwt = require('jsonwebtoken');
const router = express.Router();

// Mock data for testing without MongoDB
const mockUsers = [
  {
    id: 'admin',
    email: 'admin@spectrumcredit.com',
    firstName: 'Admin',
    lastName: 'User',
    role: 'admin'
  },
  {
    id: 'student1',
    email: 'john.doe@student.com', 
    firstName: 'John',
    lastName: 'Doe',
    role: 'student',
    password: 'password123'
  }
];

// Mock login route that works without database
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Check if it's admin login using environment variables
    if (email === process.env.ADMIN_EMAIL && password === process.env.ADMIN_PASSWORD) {
      const token = jwt.sign(
        { id: 'admin', email: process.env.ADMIN_EMAIL, role: 'admin' },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
      );
      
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
    }

    // Check for mock student login
    const mockUser = mockUsers.find(u => u.email === email.toLowerCase());
    if (mockUser && mockUser.password === password) {
      const token = jwt.sign(
        { id: mockUser.id, email: mockUser.email, role: mockUser.role },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
      );

      return res.json({
        token,
        user: {
          id: mockUser.id,
          email: mockUser.email,
          firstName: mockUser.firstName,
          lastName: mockUser.lastName,
          role: mockUser.role
        }
      });
    }

    res.status(401).json({ message: 'Invalid email or password' });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get current user
router.get('/me', (req, res) => {
  // Mock response for testing
  res.json({
    user: {
      id: 'admin',
      email: 'admin@spectrumcredit.com',
      firstName: 'Admin',
      lastName: 'User',
      role: 'admin'
    }
  });
});

module.exports = router;