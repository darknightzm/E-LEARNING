# MongoDB Setup Guide

## Quick Setup for Windows

### Option 1: MongoDB Community Server (Recommended)
1. **Download MongoDB**: Go to https://www.mongodb.com/try/download/community
2. **Install**: Run the installer and follow the setup wizard
3. **Start MongoDB**: 
   ```bash
   # As a Windows Service (automatic)
   net start MongoDB
   
   # Or manually
   "C:\Program Files\MongoDB\Server\[version]\bin\mongod.exe" --dbpath C:\data\db
   ```

### Option 2: MongoDB Atlas (Cloud - Free Tier)
1. **Sign up**: Go to https://cloud.mongodb.com/
2. **Create a free cluster**
3. **Get connection string** and update your `.env` file:
   ```
   MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/e-spectrum
   ```

### Option 3: Docker (If you have Docker installed)
```bash
docker run -d -p 27017:27017 --name mongodb mongo:latest
```

## Verifying Installation
After starting MongoDB, test the connection:
```bash
curl http://localhost:5000/api/health
```
You should see `"mongodb":"Connected"`

## Current Status
- ✅ Backend server is running on port 5000
- ❌ MongoDB is not connected
- ✅ Frontend can be started independently