# 🚀 Quick Start Guide for e-Spectrum Learning Platform

## Automatic Port Detection & Startup

The application now automatically finds and uses available ports, so you don't need to worry about port conflicts!

## Starting the Application

### Option 1: Simple Start (Recommended)
```bash
# From the root directory
npm start
```

### Option 2: Development Mode
```bash
npm run dev
```

### Option 3: Manual Backend Start
```bash
# Install dependencies first
npm run install-deps

# Start backend only
npm run backend
```

## What Happens When You Start

1. 🔍 **Port Detection**: Automatically finds available ports (5000-5100)
2. 🚀 **Backend Start**: Launches the Express server on found port
3. 📝 **Config Generation**: Creates `frontend/server-info.json` with server details
4. 🌐 **Frontend Setup**: Frontend automatically detects and connects to backend

## Accessing the Application

Once started, the console will show:
```
📍 Server running on http://localhost:[DETECTED_PORT]
```

Open that URL in your browser!

## Default Login Credentials

**Admin Access:**
- Email: `admin@spectrumcredit.com`
- Password: `admin123`

**Student Access:**
- Use credentials created by admin via bulk upload

## Troubleshooting

### Port Issues
- The app tries ports 5000-5100 automatically
- If all ports are busy, try closing other applications
- Run as administrator if needed (Windows)

### Connection Issues
- Check firewall settings
- Ensure MongoDB is running (if using local DB)
- Verify environment variables in `backend/.env`

### Frontend API Issues
- The frontend automatically detects the backend
- If detection fails, it falls back to localhost:5000
- Check browser console for connection logs

## Features

✅ **Automatic Port Detection**
✅ **Smart Frontend-Backend Connection**  
✅ **Graceful Startup & Shutdown**
✅ **Development-Friendly**
✅ **Production Ready**

## Need Help?

Check the console output for detailed information about:
- Which port the server is running on
- Database connection status
- API endpoint availability
- Any error messages or troubleshooting tips

The application is now much more robust and should work out-of-the-box on any system! 🎉