const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const authMockRoutes = require('./routes/auth-mock');

dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Test route
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'Mock Server is running (MongoDB not required)', 
    mongodb: 'Mock Mode - No Database',
    timestamp: new Date().toISOString()
  });
});

// Mock routes
app.use('/api/auth', authMockRoutes);

// Mock courses endpoint
app.get('/api/courses', (req, res) => {
  res.json([
    {
      _id: '1',
      title: 'Financial Planning Basics',
      description: 'Learn the fundamentals of financial planning and consultation.',
      videoLinks: [
        { title: 'Introduction to Financial Planning', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', order: 0 }
      ],
      enrolledStudents: [],
      isActive: true
    }
  ]);
});

// Mock user stats
app.get('/api/users/stats', (req, res) => {
  res.json({ totalUsers: 5, activeUsers: 3 });
});

const PORT = process.env.PORT || 5001; // Use different port to avoid conflict
app.listen(PORT, () => {
  console.log(`Mock Server running on port ${PORT}`);
  console.log('This is a temporary server for testing without MongoDB');
  console.log('Please install MongoDB for full functionality');
});

module.exports = app;