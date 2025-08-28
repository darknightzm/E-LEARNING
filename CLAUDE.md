# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

e-Spectrum is a comprehensive learning management system built for Spectrum Credit to provide professional development and training for financial consultants. The platform features separate dashboards for administrators and students with secure authentication and role-based access control.

## Architecture

### Backend (`/backend`)
- **Technology**: Node.js with Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT tokens with bcryptjs for password hashing
- **File Upload**: Multer for handling Excel files and certificates
- **Excel Processing**: xlsx library for bulk user imports

### Frontend (`/frontend`)
- **Technology**: Next.js 15 with React 19 and TypeScript
- **Styling**: Tailwind CSS with blue/white color scheme
- **HTTP Client**: Axios with interceptors for authentication
- **State Management**: React Context API for authentication

### Key Features
1. **Admin Dashboard**: Course management, user bulk upload, certificate management
2. **Student Dashboard**: Course browsing, enrollment, video watching, certificate downloads
3. **Authentication**: Environment-based admin credentials, database-stored student accounts
4. **Video Tracking**: Automatic progress tracking when videos are watched
5. **Certificate System**: File upload/download with completion verification

## Development Commands

### Backend
```bash
cd backend
npm run dev    # Start development server with nodemon
npm start      # Start production server
```

### Frontend
```bash
cd frontend
npm run dev    # Start Next.js development server
npm run build  # Build for production
npm start      # Start production server
npm run lint   # Run ESLint
```

### Environment Setup
1. Copy `backend/.env` and configure:
   - `MONGODB_URI`: MongoDB connection string
   - `JWT_SECRET`: Secret key for JWT tokens
   - `ADMIN_EMAIL`: Admin login email
   - `ADMIN_PASSWORD`: Admin login password

2. Start MongoDB service
3. Run backend: `cd backend && npm run dev`
4. Run frontend: `cd frontend && npm run dev`

## Database Models

### User Model
- Fields: email, firstName, lastName, employeeId, password, role
- Relationships: enrolledCourses, watchedVideos, certificates
- Authentication: bcrypt password hashing, JWT tokens

### Course Model
- Fields: title, description, videoLinks, enrolledStudents, isActive
- Video Links: title, url, duration, order
- Student tracking: enrollment dates, progress

## API Endpoints

### Authentication
- `POST /api/auth/login` - Admin/student login
- `GET /api/auth/me` - Get current user

### Courses
- `GET /api/courses` - Get all active courses
- `POST /api/courses` - Create course (admin)
- `PUT /api/courses/:id` - Update course (admin)
- `DELETE /api/courses/:id` - Soft delete course (admin)
- `POST /api/courses/:id/enroll` - Enroll in course (student)
- `POST /api/courses/:courseId/watch/:videoId` - Track video watch

### Users
- `GET /api/users` - Get all students (admin)
- `GET /api/users/stats` - Get user statistics (admin)
- `POST /api/users/bulk-upload` - Bulk upload via Excel (admin)
- `GET /api/users/my-courses` - Get enrolled courses (student)

### Certificates
- `POST /api/certificates/upload/:userId/:courseId` - Upload certificate (admin)
- `GET /api/certificates/my-certificates` - Get certificates (student)
- `GET /api/certificates/download/:filename` - Download certificate

## Security Features

1. **Admin Authentication**: Credentials stored in environment variables
2. **Student Authentication**: Database-stored accounts, no self-registration
3. **JWT Protection**: All API endpoints protected with middleware
4. **Role-Based Access**: Admin/student route protection
5. **File Upload Security**: Type and size validation for certificates and Excel files

## Excel Upload Format

The bulk user upload expects Excel files with these columns:
- firstName
- lastName
- email
- employeeId
- password

## Video Integration

Supports YouTube and Vimeo video URLs with automatic embed conversion:
- YouTube: `youtube.com/watch?v=` or `youtu.be/`
- Vimeo: `vimeo.com/`

## Styling Guidelines

- Primary colors: Blue (#3B82F6) and white
- Design system: Modern cards, shadows, and gradients
- Responsive: Mobile-first approach with Tailwind breakpoints
- Icons: Emoji-based for visual consistency

## File Structure

```
/backend
  /models      - Mongoose schemas
  /routes      - API route handlers
  /middleware  - Authentication middleware
  /uploads     - File storage (certificates, temp files)
  server.js    - Express app entry point

/frontend
  /src
    /app       - Next.js app router pages
    /components - Reusable React components
    /contexts   - React context providers
    /lib        - Utilities (API client)
```

## Development Notes

- Backend runs on port 5000, frontend on port 3000
- MongoDB connection configured for local development
- CORS enabled for frontend communication
- File uploads stored locally in backend/uploads directory
- Authentication tokens stored in localStorage (frontend)