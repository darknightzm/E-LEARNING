const express = require('express');
const Course = require('../models/Course');
const User = require('../models/User');
const router = express.Router();

// Initialize sample data (for development only)
router.post('/sample-data', async (req, res) => {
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
          },
          {
            title: 'Handling Difficult Conversations',
            url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
            duration: '22 minutes',
            order: 1
          }
        ],
        category: 'Communication',
        totalDuration: '40 minutes',
        isActive: true
      },
      {
        title: 'Compliance and Regulations',
        description: 'Stay updated with the latest financial regulations and compliance requirements in the industry.',
        videoLinks: [
          {
            title: 'Understanding Financial Regulations',
            url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
            duration: '25 minutes',
            order: 0
          }
        ],
        category: 'Compliance',
        totalDuration: '25 minutes',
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
      },
      {
        firstName: 'Michael',
        lastName: 'Brown',
        email: 'michael.brown@spectrumcredit.com',
        employeeId: 'SC003',
        password: 'password123',
        role: 'student'
      }
    ];

    const users = await User.insertMany(sampleStudents);
    console.log(`✅ Created ${users.length} sample students`);

    // Enroll some students in courses
    const johnUser = users[0];
    johnUser.enrolledCourses.push({
      courseId: courses[0]._id,
      enrolledAt: new Date(),
      progress: 50
    });
    await johnUser.save();

    const sarahUser = users[1];
    sarahUser.enrolledCourses.push({
      courseId: courses[0]._id,
      enrolledAt: new Date(),
      progress: 100,
      completedAt: new Date()
    });
    sarahUser.enrolledCourses.push({
      courseId: courses[1]._id,
      enrolledAt: new Date(),
      progress: 25
    });
    await sarahUser.save();

    console.log('✅ Enrolled students in courses');

    res.json({
      message: 'Sample data initialized successfully',
      data: {
        courses: courses.length,
        students: users.length,
        enrollments: 3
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

module.exports = router;