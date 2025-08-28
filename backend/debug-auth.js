// Debug authentication script
const jwt = require('jsonwebtoken');
require('dotenv').config();

console.log('🔍 JWT Debug Script');
console.log('===================');
console.log('JWT_SECRET exists:', !!process.env.JWT_SECRET);
console.log('JWT_SECRET:', process.env.JWT_SECRET);

// Test token creation
try {
  console.log('\n📝 Creating test token...');
  const testToken = jwt.sign(
    { id: 'admin', email: 'admin@spectrumcredit.com', role: 'admin' },
    process.env.JWT_SECRET,
    { expiresIn: '24h' }
  );
  console.log('✅ Token created successfully');
  console.log('Token:', testToken);
  
  // Test token verification
  console.log('\n🔍 Verifying token...');
  const decoded = jwt.verify(testToken, process.env.JWT_SECRET);
  console.log('✅ Token verified successfully');
  console.log('Decoded:', decoded);
  
} catch (error) {
  console.error('❌ JWT test failed:', error.message);
  console.error('Stack:', error.stack);
}