const express = require('express');
const Course = require('../models/Course');
const User = require('../models/User');
const { authenticate, requireAdmin } = require('../middleware/auth');
const router = express.Router();

// Test route without auth
router.get('/test', async (req, res) => {
  console.log('📚 Test courses route called');
  res.json({ message: 'Test route working' });
});

// Get all courses
router.get('/', authenticate, async (req, res) => {
  try {
    const courses = await Course.find({ isActive: true })
      .populate('enrolledStudents.userId', 'firstName lastName email');
    res.json(courses);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching courses', error: error.message });
  }
});

// Get course by ID
router.get('/:id', authenticate, async (req, res) => {
  try {
    const course = await Course.findById(req.params.id)
      .populate('enrolledStudents.userId', 'firstName lastName email');
    
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }
    
    res.json(course);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching course', error: error.message });
  }
});

// Create new course (Admin only)
router.post('/', authenticate, requireAdmin, async (req, res) => {
  try {
    const { title, description, videoLinks, category, totalDuration } = req.body;
    
    const course = new Course({
      title,
      description,
      videoLinks,
      category,
      totalDuration
    });
    
    await course.save();
    res.status(201).json(course);
  } catch (error) {
    res.status(400).json({ message: 'Error creating course', error: error.message });
  }
});

// Update course (Admin only)
router.put('/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    const course = await Course.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }
    
    res.json(course);
  } catch (error) {
    res.status(400).json({ message: 'Error updating course', error: error.message });
  }
});

// Delete course (Admin only)
router.delete('/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    const course = await Course.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );
    
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }
    
    res.json({ message: 'Course deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting course', error: error.message });
  }
});

// Enroll in course (Student only)
router.post('/:id/enroll', authenticate, async (req, res) => {
  try {
    if (req.user.role === 'admin') {
      return res.status(403).json({ message: 'Admins cannot enroll in courses' });
    }

    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    const user = await User.findById(req.user._id);
    
    // Check if already enrolled
    const alreadyEnrolled = user.enrolledCourses.some(
      enrollment => enrollment.courseId.toString() === req.params.id
    );
    
    if (alreadyEnrolled) {
      return res.status(400).json({ message: 'Already enrolled in this course' });
    }

    // Add to user's enrolled courses
    user.enrolledCourses.push({
      courseId: req.params.id,
      enrolledAt: new Date()
    });
    await user.save();

    // Add to course's enrolled students
    course.enrolledStudents.push({
      userId: req.user._id,
      enrolledAt: new Date()
    });
    await course.save();

    res.json({ message: 'Successfully enrolled in course' });
  } catch (error) {
    res.status(500).json({ message: 'Error enrolling in course', error: error.message });
  }
});

// Track video watch
router.post('/:courseId/watch/:videoId', authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    
    // Check if video already watched
    const alreadyWatched = user.watchedVideos.some(
      video => video.courseId.toString() === req.params.courseId && video.videoId === req.params.videoId
    );
    
    if (!alreadyWatched) {
      user.watchedVideos.push({
        courseId: req.params.courseId,
        videoId: req.params.videoId,
        watchedAt: new Date()
      });
      await user.save();
    }

    res.json({ message: 'Video watch recorded' });
  } catch (error) {
    res.status(500).json({ message: 'Error recording video watch', error: error.message });
  }
});

module.exports = router;