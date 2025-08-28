const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const authRoutes = require('./routes/auth');
const courseRoutes = require('./routes/courses');
const userRoutes = require('./routes/users');
const certificateRoutes = require('./routes/certificates');
const initRoutes = require('./routes/init');

dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files from frontend directory
const path = require('path');
app.use(express.static(path.join(__dirname, '../frontend')));

// Serve index.html for root route
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// Test route
app.get('/api/health', (req, res) => {
  const mongoStatus = {
    0: 'Disconnected',
    1: 'Connected', 
    2: 'Connecting',
    3: 'Disconnecting'
  };
  
  res.json({ 
    status: 'Server is running', 
    mongodb: mongoStatus[mongoose.connection.readyState] || 'Unknown',
    mongoReadyState: mongoose.connection.readyState,
    dbName: mongoose.connection.db?.databaseName || 'Not connected',
    timestamp: new Date().toISOString()
  });
});

// Test JWT endpoint
app.post('/api/test-jwt', (req, res) => {
  const jwt = require('jsonwebtoken');
  console.log('🧪 JWT Test endpoint called');
  console.log('JWT_SECRET exists:', !!process.env.JWT_SECRET);
  console.log('JWT_SECRET:', process.env.JWT_SECRET);
  
  try {
    // Create a test token
    const testToken = jwt.sign(
      { id: 'test', email: 'test@test.com', role: 'test' },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );
    console.log('✅ Test token created');
    
    // Verify the test token
    const decoded = jwt.verify(testToken, process.env.JWT_SECRET);
    console.log('✅ Test token verified:', decoded);
    
    res.json({
      message: 'JWT test successful',
      token: testToken,
      decoded: decoded
    });
  } catch (error) {
    console.error('❌ JWT test failed:', error);
    res.status(500).json({
      message: 'JWT test failed',
      error: error.message
    });
  }
});

// Temporary mock endpoints for immediate testing
app.get('/api/courses-public', (req, res) => {
  console.log('📚 Public courses endpoint called');
  res.json([
    {
      _id: '1',
      title: 'Financial Planning Fundamentals',
      description: 'Learn the basics of financial planning and wealth management.',
      videoLinks: [
        { title: 'Introduction to Financial Planning', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', order: 0 }
      ],
      enrolledStudents: [],
      isActive: true
    }
  ]);
});

app.get('/api/users-stats', (req, res) => {
  console.log('📊 User stats endpoint called');
  res.json({ totalUsers: 5, activeUsers: 3 });
});

// Initialize sample data endpoint
app.post('/api/init-data', async (req, res) => {
  const Course = require('./models/Course');
  const User = require('./models/User');
  
  try {
    console.log('🌱 Initializing sample data...');
    
    // Clear existing data
    await Course.deleteMany({});
    await User.deleteMany({});
    
    // Create sample courses
    const sampleCourses = [
      {
        title: 'Financial Planning Fundamentals',
        description: 'Learn the core principles of financial planning, investment strategies, and client consultation techniques.',
        videoLinks: [
          {
            title: 'Introduction to Financial Planning',
            url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
            duration: '15 minutes',
            order: 0
          },
          {
            title: 'Investment Portfolio Basics',
            url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
            duration: '20 minutes',
            order: 1
          }
        ],
        category: 'Financial Planning',
        totalDuration: '35 minutes',
        isActive: true
      },
      {
        title: 'Client Communication Skills',
        description: 'Master the art of effective communication with clients, handling objections, and building trust.',
        videoLinks: [
          {
            title: 'Building Rapport with Clients',
            url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
            duration: '18 minutes',
            order: 0
          }
        ],
        category: 'Communication',
        totalDuration: '18 minutes',
        isActive: true
      }
    ];

    const courses = await Course.insertMany(sampleCourses);
    console.log(`✅ Created ${courses.length} sample courses`);

    // Create sample students
    const sampleStudents = [
      {
        firstName: 'John',
        lastName: 'Smith',
        email: 'john.smith@spectrumcredit.com',
        employeeId: 'SC001',
        password: 'password123',
        role: 'student'
      },
      {
        firstName: 'Sarah',
        lastName: 'Johnson',
        email: 'sarah.johnson@spectrumcredit.com',
        employeeId: 'SC002',
        password: 'password123',
        role: 'student'
      }
    ];

    // Create users individually to trigger password hashing middleware
    const users = [];
    for (const studentData of sampleStudents) {
      const user = new User(studentData);
      await user.save();
      users.push(user);
    }
    console.log(`✅ Created ${users.length} sample students`);

    res.json({
      message: 'Sample data initialized successfully',
      data: {
        courses: courses.length,
        students: users.length
      }
    });
  } catch (error) {
    console.error('❌ Error initializing sample data:', error);
    res.status(500).json({ 
      message: 'Error initializing sample data', 
      error: error.message 
    });
  }
});

// Test route for debugging
app.get('/api/debug-test', (req, res) => {
  console.log('🔍 Debug test route called');
  res.json({ message: 'Debug test working', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/users', userRoutes);
app.use('/api/certificates', certificateRoutes);
app.use('/api/init', initRoutes);

// MongoDB connection
console.log('🔧 Environment Configuration:');
console.log('MongoDB URI:', process.env.MONGODB_URI ? 'Atlas URI configured' : 'Using localhost');
console.log('JWT Secret exists:', !!process.env.JWT_SECRET);
console.log('Admin email:', process.env.ADMIN_EMAIL);

const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/e-spectrum';
console.log('🌐 Attempting MongoDB connection...');

mongoose.connect(mongoUri)
.then(() => {
  console.log('✅ Connected to MongoDB successfully!');
  console.log('Database ready for operations');
})
.catch(err => {
  console.error('❌ MongoDB connection error:', err.message);
  console.log('📝 Connection details:');
  console.log('- URI:', mongoUri);
  console.log('- Error type:', err.name);
  
  if (mongoUri.includes('mongodb+srv')) {
    console.log('🔍 Atlas connection troubleshooting:');
    console.log('- Check network access (IP whitelist)');
    console.log('- Verify username and password');
    console.log('- Ensure cluster is running');
  } else {
    console.log('💡 Please make sure MongoDB is running on your system');
  }
});

// Function to find an available port
const net = require('net');

function findAvailablePort(startPort = 5000, maxPort = 5100) {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    
    function tryPort(port) {
      if (port > maxPort) {
        reject(new Error(`No available ports found between ${startPort} and ${maxPort}`));
        return;
      }
      
      server.listen(port, () => {
        const actualPort = server.address().port;
        server.close(() => {
          resolve(actualPort);
        });
      });
      
      server.on('error', (err) => {
        if (err.code === 'EADDRINUSE') {
          console.log(`Port ${port} is busy, trying next port...`);
          tryPort(port + 1);
        } else {
          reject(err);
        }
      });
    }
    
    tryPort(startPort);
  });
}

// Start server on available port
(async () => {
  try {
    const PORT = process.env.PORT || 3000;
    
    const server = app.listen(PORT, () => {
      console.log('🚀 e-Spectrum Backend Server Started!');
      console.log(`📍 Server running on http://localhost:${PORT}`);
      console.log(`🌐 Server accessible at:`);
      console.log(`   - Local: http://localhost:${PORT}`);
      console.log(`   - Network: http://127.0.0.1:${PORT}`);
      console.log('');
      console.log('🔗 API endpoints available:');
      console.log('  - POST /api/auth/login (Authentication)');
      console.log('  - GET /api/health (Health check)');
      console.log('  - GET /api/courses (Course list)');
      console.log('');
      console.log('🔐 Admin login credentials:');
      console.log(`  Email: ${process.env.ADMIN_EMAIL || 'admin@spectrumcredit.com'}`);
      console.log(`  Password: ${process.env.ADMIN_PASSWORD || 'admin123'}`);
      console.log('');
      console.log('🎯 Ready to receive login requests!');
      
      // Write port info to a file that frontend can read
      const fs = require('fs');
      const serverInfo = {
        port: PORT,
        baseUrl: `http://localhost:${PORT}`,
        apiUrl: `http://localhost:${PORT}/api`,
        timestamp: new Date().toISOString()
      };
      
      try {
        fs.writeFileSync(path.join(__dirname, '../frontend/server-info.json'), JSON.stringify(serverInfo, null, 2));
        console.log('📝 Server info written to frontend/server-info.json');
      } catch (err) {
        console.warn('⚠️ Could not write server info file:', err.message);
      }
    });

    // Graceful shutdown
    process.on('SIGTERM', () => {
      console.log('🛑 SIGTERM received, shutting down gracefully...');
      server.close(() => {
        console.log('✅ Server closed');
        process.exit(0);
      });
    });

    process.on('SIGINT', () => {
      console.log('🛑 SIGINT received, shutting down gracefully...');
      server.close(() => {
        console.log('✅ Server closed');
        process.exit(0);
      });
    });

  } catch (error) {
    console.error('❌ Failed to start server:', error.message);
    process.exit(1);
  }
})();