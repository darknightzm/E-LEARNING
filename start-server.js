#!/usr/bin/env node

const { spawn } = require('child_process');
const path = require('path');
const net = require('net');

console.log('🚀 Starting e-Spectrum Learning Platform...\n');

// Function to check if port is available
function isPortAvailable(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    
    server.listen(port, () => {
      server.once('close', () => {
        resolve(true);
      });
      server.close();
    });
    
    server.on('error', () => {
      resolve(false);
    });
  });
}

// Function to find available port
async function findAvailablePort(startPort = 5000, maxPort = 5100) {
  for (let port = startPort; port <= maxPort; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available ports found between ${startPort} and ${maxPort}`);
}

async function startServer() {
  try {
    // Find available port
    const port = await findAvailablePort();
    console.log(`✅ Found available port: ${port}`);
    
    // Set environment variable
    process.env.PORT = port;
    
    // Start the backend server
    console.log('🔄 Starting backend server...\n');
    
    const backendPath = path.join(__dirname, 'backend', 'server.js');
    const serverProcess = spawn('node', [backendPath], {
      env: { ...process.env, PORT: port },
      stdio: 'inherit',
      cwd: path.join(__dirname, 'backend')
    });
    
    serverProcess.on('error', (err) => {
      console.error('❌ Failed to start server:', err.message);
      process.exit(1);
    });
    
    serverProcess.on('exit', (code) => {
      console.log(`\n🛑 Server process exited with code ${code}`);
      process.exit(code);
    });
    
    // Graceful shutdown
    process.on('SIGINT', () => {
      console.log('\n🛑 Received SIGINT, shutting down...');
      serverProcess.kill('SIGINT');
    });
    
    process.on('SIGTERM', () => {
      console.log('\n🛑 Received SIGTERM, shutting down...');
      serverProcess.kill('SIGTERM');
    });
    
  } catch (error) {
    console.error('❌ Error starting server:', error.message);
    console.log('\n💡 Troubleshooting tips:');
    console.log('  - Make sure no other applications are using ports 5000-5100');
    console.log('  - Try running as administrator if on Windows');
    console.log('  - Check firewall settings');
    process.exit(1);
  }
}

// Show helpful information
console.log('📋 e-Spectrum Learning Platform Startup');
console.log('=====================================');
console.log('This script will:');
console.log('  1. 🔍 Find an available port (5000-5100)');
console.log('  2. 🚀 Start the backend server');
console.log('  3. 🌐 Make the app accessible in your browser');
console.log('');
console.log('💡 Once started, open your browser to: http://localhost:[PORT]');
console.log('');

startServer();