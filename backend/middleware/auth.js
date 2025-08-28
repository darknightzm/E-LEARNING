const jwt = require('jsonwebtoken');
const User = require('../models/User');

const authenticate = async (req, res, next) => {
  console.log('🔒 ===== AUTHENTICATION MIDDLEWARE ENTRY POINT =====');
  console.log('🔒 Middleware called for:', req.method, req.url);
  console.log('🔒 Headers:', req.headers);
  
  try {
    console.log('🔒 Inside try block');
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      console.log('❌ No token provided');
      return res.status(401).json({ message: 'Access denied. No token provided.' });
    }

    console.log('🎫 Token received, verifying...');
    console.log('🔑 JWT_SECRET exists:', !!process.env.JWT_SECRET);
    console.log('🔑 JWT_SECRET length:', process.env.JWT_SECRET?.length);
    console.log('🎫 Token preview:', token.substring(0, 50) + '...');
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log('✅ Token decoded:', { id: decoded.id, email: decoded.email, role: decoded.role });

    // Handle admin user (no database record)
    if (decoded.id === 'admin' && decoded.role === 'admin') {
      console.log('👑 Admin user authenticated from token');
      req.user = {
        id: 'admin',
        _id: 'admin',
        email: decoded.email,
        role: 'admin',
        firstName: 'Admin',
        lastName: 'User'
      };
      return next();
    }

    // Handle regular users (database lookup)
    console.log('👤 Looking up user in database');
    const user = await User.findById(decoded.id).select('-password');
    
    if (!user) {
      console.log('❌ User not found in database');
      return res.status(401).json({ message: 'Invalid token - user not found.' });
    }

    console.log('✅ User found and authenticated:', user.email);
    req.user = user;
    next();
  } catch (error) {
    console.log('🚨 Authentication error:', error.message);
    res.status(401).json({ message: 'Invalid token.' });
  }
};

const requireAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Access denied. Admin privileges required.' });
  }
  next();
};

module.exports = { authenticate, requireAdmin };