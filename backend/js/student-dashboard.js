// Student Dashboard Logic
class StudentDashboard {
    constructor() {
        this.courses = [];
        this.myCourses = [];
        this.certificates = [];
        this.init();
    }

    async init() {
        // Check authentication
        if (!auth.isAuthenticated() || auth.user.role !== 'student') {
            window.location.href = '/';
            return;
        }

        // Initialize UI
        this.initializeUI();
        
        // Load dashboard data
        await this.loadDashboardData();
    }

    initializeUI() {
        // Set user name and welcome message
        const userName = document.getElementById('userName');
        const welcomeMessage = document.getElementById('welcomeMessage');
        
        if (userName && auth.user) {
            userName.textContent = `${auth.user.firstName} ${auth.user.lastName}`;
        }
        
        if (welcomeMessage && auth.user) {
            welcomeMessage.textContent = `Welcome back, ${auth.user.firstName}!`;
        }

        // Logout button
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => {
                auth.logout();
            });
        }
    }

    async loadDashboardData() {
        try {
            // Load all courses
            await this.loadCourses();
            
            // Load user's courses
            await this.loadMyCourses();
            
            // Load certificates
            await this.loadCertificates();
            
            // Update statistics
            this.updateStatistics();
        } catch (error) {
            console.error('Error loading dashboard data:', error);
        }
    }

    async loadCourses() {
        try {
            this.courses = await auth.apiCall('/courses');
            this.renderCourses();
        } catch (error) {
            console.error('Error loading courses:', error);
            document.getElementById('coursesContainer').innerHTML = 
                '<p style="color: #dc2626;">Error loading courses. Please refresh the page.</p>';
        }
    }

    async loadMyCourses() {
        try {
            const response = await auth.apiCall('/users/my-courses');
            console.log('📚 My courses API response:', response);
            
            // Handle both old format (array) and new format (object with courses)
            this.myCourses = response.courses || response || [];
            console.log('📚 Processed my courses:', this.myCourses.length);
            
            this.renderMyCourses();
        } catch (error) {
            console.error('Error loading my courses:', error);
            document.getElementById('myCourses').innerHTML = 
                '<p style="color: #6b7280;">No enrolled courses yet.</p>';
        }
    }

    async loadCertificates() {
        try {
            const response = await auth.apiCall('/certificates/my-certificates');
            this.certificates = response.certificates || [];
            this.renderCertificates();
        } catch (error) {
            console.error('Error loading certificates:', error);
            document.getElementById('myCertificates').innerHTML = 
                '<p style="color: #6b7280;">No certificates yet.</p>';
        }
    }

    renderCourses() {
        const container = document.getElementById('coursesContainer');
        
        // Filter out already enrolled courses
        const availableCourses = this.courses.filter(course => !this.isEnrolled(course._id));
        
        if (!availableCourses.length) {
            if (this.myCourses.length > 0) {
                container.innerHTML = `
                    <div style="text-align: center; padding: 40px 20px; color: #6b7280;">
                        <div style="font-size: 3rem; margin-bottom: 16px;">🎓</div>
                        <h4 style="color: #374151; margin-bottom: 8px;">All available courses enrolled!</h4>
                        <p>Great job! You've enrolled in all available courses. Check "My Enrolled Courses" section below to continue learning.</p>
                    </div>
                `;
            } else {
                container.innerHTML = '<p style="color: #6b7280;">No courses available at the moment.</p>';
            }
            return;
        }

        const coursesHtml = availableCourses.map(course => `
            <div class="course-card" id="course-${course._id}">
                <div class="course-header">
                    <h4 class="course-title">${course.title}</h4>
                    <div class="course-meta">
                        ${course.videoLinks ? course.videoLinks.length : 0} videos • 
                        ${course.totalDuration || 'Duration varies'} •
                        <span style="color: #3b82f6; font-weight: 600;">Available</span>
                    </div>
                </div>
                <div class="course-body">
                    <p class="course-description">${course.description}</p>
                    
                    ${course.videoLinks && course.videoLinks.length > 0 ? `
                        <div class="course-videos">
                            <h4>Course Content:</h4>
                            <ul class="video-list">
                                ${course.videoLinks.slice(0, 3).map(video => `
                                    <li class="video-item">📹 ${video.title} ${video.duration ? `(${video.duration})` : ''}</li>
                                `).join('')}
                                ${course.videoLinks.length > 3 ? `<li class="video-item">...and ${course.videoLinks.length - 3} more videos</li>` : ''}
                            </ul>
                        </div>
                    ` : ''}
                    
                    <div style="display: flex; gap: 8px; margin-top: 16px;">
                        <button class="btn" id="enroll-btn-${course._id}" onclick="studentDashboard.enrollInCourse('${course._id}')">
                            Enroll Now
                        </button>
                        <button class="btn btn-secondary" onclick="studentDashboard.previewCourse('${course._id}')">
                            Preview Course
                        </button>
                    </div>
                </div>
            </div>
        `).join('');

        container.innerHTML = `<div class="courses-grid">${coursesHtml}</div>`;
    }

    renderMyCourses() {
        const container = document.getElementById('myCourses');
        
        if (!this.myCourses.length) {
            container.innerHTML = `
                <div style="text-align: center; padding: 40px 20px; color: #6b7280;">
                    <div style="font-size: 3rem; margin-bottom: 16px;">📚</div>
                    <h4 style="color: #374151; margin-bottom: 8px;">No enrolled courses yet</h4>
                    <p>Browse available courses above and start your learning journey!</p>
                </div>
            `;
            return;
        }

        const myCoursesHtml = this.myCourses.map(enrollment => {
            // Handle both old format and new format
            let course, courseId, progress, enrolledAt;
            
            if (enrollment.courseId && typeof enrollment.courseId === 'object') {
                // New format: courseId is populated object
                course = enrollment.courseId;
                courseId = course._id;
                progress = enrollment.progress || 0;
                enrolledAt = enrollment.enrolledAt;
            } else {
                // Old format: courseId is just an ID
                courseId = enrollment.courseId;
                course = this.courses.find(c => c._id === courseId);
                progress = enrollment.progress || 0;
                enrolledAt = enrollment.enrolledAt;
            }
            
            if (!course) return '';
            
            const enrolledDate = new Date(enrolledAt).toLocaleDateString();
            const videosWatched = Math.floor((progress / 100) * (course.videoLinks?.length || 1));
            const isCompleted = progress === 100;
            
            return `
                <div class="course-card" style="border-left: 4px solid ${isCompleted ? '#059669' : '#3b82f6'};">
                    <div class="course-header">
                        <h4 class="course-title" style="cursor: pointer; color: #3b82f6;" onclick="studentDashboard.continueCourse('${courseId}')">${course.title}</h4>
                        <div class="course-meta">
                            ${isCompleted ? '✅ Completed' : `${progress}% complete`} • 
                            Enrolled: ${enrolledDate}
                        </div>
                    </div>
                    <div class="course-body">
                        <p class="course-description">${course.description}</p>
                        
                        <div style="margin: 16px 0;">
                            <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
                                <span style="font-size: 0.875rem; color: #374151;">
                                    Videos: ${videosWatched}/${course.videoLinks?.length || 0}
                                </span>
                                <span style="font-size: 0.875rem; color: ${isCompleted ? '#059669' : '#3b82f6'}; font-weight: 600;">
                                    ${progress}%
                                </span>
                            </div>
                            <div style="background: #f3f4f6; border-radius: 8px; height: 10px; overflow: hidden;">
                                <div style="background: ${isCompleted ? '#059669' : '#3b82f6'}; height: 100%; width: ${progress}%; transition: width 0.3s;"></div>
                            </div>
                        </div>
                        
                        ${course.videoLinks && course.videoLinks.length > 0 ? `
                            <div class="course-videos" style="margin: 12px 0;">
                                <h5 style="font-size: 14px; color: #374151; margin-bottom: 8px;">Course Content:</h5>
                                <ul class="video-list">
                                    ${course.videoLinks.slice(0, 2).map(video => `
                                        <li class="video-item">
                                            📹 ${video.title} ${video.duration ? `(${video.duration})` : ''}
                                        </li>
                                    `).join('')}
                                    ${course.videoLinks.length > 2 ? `<li class="video-item" style="color: #6b7280;">...and ${course.videoLinks.length - 2} more videos</li>` : ''}
                                </ul>
                            </div>
                        ` : ''}
                        
                        <div style="display: flex; gap: 8px; margin-top: 16px; flex-wrap: wrap;">
                            <button class="btn" onclick="studentDashboard.continueCourse('${courseId}')" style="flex: 1; min-width: 140px;">
                                ${isCompleted ? '📚 Review Course' : '▶️ Continue Learning'}
                            </button>
                            <button class="btn btn-secondary" onclick="studentDashboard.viewProgress('${courseId}')" style="min-width: 120px;">
                                📊 Progress
                            </button>
                            ${isCompleted ? `
                                <button class="btn" style="background: #059669; min-width: 120px;" onclick="studentDashboard.downloadCertificate('${courseId}')">
                                    🏆 Certificate
                                </button>
                            ` : ''}
                        </div>
                    </div>
                </div>
            `;
        }).filter(html => html).join('');

        container.innerHTML = `<div class="courses-grid">${myCoursesHtml}</div>`;
    }

    renderCertificates() {
        const container = document.getElementById('myCertificates');
        
        if (!this.certificates.length) {
            container.innerHTML = '<p style="color: #6b7280;">Complete courses to earn certificates!</p>';
            return;
        }

        const certificatesHtml = this.certificates.map(cert => {
            const course = this.courses.find(c => c._id === cert.courseId);
            return `
                <div class="certificate-item" style="display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid #f3f4f6;">
                    <div>
                        <strong>🏆 ${course ? course.title : 'Course Certificate'}</strong>
                        <div style="color: #6b7280; font-size: 0.875rem;">
                            Earned: ${new Date(cert.uploadedAt).toLocaleDateString()}
                        </div>
                    </div>
                    <button class="btn btn-secondary" onclick="studentDashboard.downloadCertificate('${cert.filename}')">
                        Download
                    </button>
                </div>
            `;
        }).join('');

        container.innerHTML = certificatesHtml;
    }

    updateStatistics() {
        document.getElementById('enrolledCourses').textContent = this.myCourses.length;
        
        const completedCount = this.myCourses.filter(course => course.progress === 100).length;
        document.getElementById('completedCourses').textContent = completedCount;
        
        document.getElementById('certificatesEarned').textContent = this.certificates.length;
        
        // Calculate estimated hours (placeholder)
        const estimatedHours = this.myCourses.length * 2;
        document.getElementById('hoursLearned').textContent = estimatedHours;
    }

    isEnrolled(courseId) {
        return this.myCourses.some(course => 
            course.courseId === courseId || 
            (course.courseId && course.courseId._id === courseId)
        );
    }

    getEnrollment(courseId) {
        return this.myCourses.find(course => 
            course.courseId === courseId || 
            (course.courseId && course.courseId._id === courseId)
        );
    }

    async enrollInCourse(courseId) {
        const enrollButton = document.getElementById(`enroll-btn-${courseId}`);
        const course = this.courses.find(c => c._id === courseId);
        
        try {
            console.log('🎓 Enrolling in course:', courseId);
            
            // Check if already enrolled first
            if (this.isEnrolled(courseId)) {
                console.log('⚠️ Already enrolled, opening course');
                this.continueCourse(courseId);
                return;
            }

            // Update button state
            if (enrollButton) {
                enrollButton.disabled = true;
                enrollButton.textContent = 'Enrolling...';
            }

            const response = await auth.apiCall(`/courses/${courseId}/enroll`, { method: 'POST' });
            console.log('✅ Enrollment successful:', response);
            
            // Show success message
            this.showNotification(`Successfully enrolled in "${course ? course.title : 'course'}"!`, 'success');
            
            // Refresh data and update UI
            await this.loadMyCourses();
            this.renderCourses();
            this.updateStatistics();
            
        } catch (error) {
            console.error('❌ Error enrolling in course:', error);
            
            // Handle specific error messages
            let errorMessage = error.message || 'Failed to enroll in course';
            if (errorMessage.includes('Already enrolled')) {
                errorMessage = 'You are already enrolled in this course!';
                // Refresh data to sync state
                await this.loadMyCourses();
                this.renderCourses();
            }
            
            this.showNotification(errorMessage, 'error');
            
            // Reset button state
            if (enrollButton) {
                enrollButton.disabled = false;
                enrollButton.textContent = 'Enroll Now';
            }
        }
    }

    continueCourse(courseId) {
        // Redirect to course player
        window.location.href = `/course-player.html?id=${courseId}`;
    }

    previewCourse(courseId) {
        const course = this.courses.find(c => c._id === courseId);
        if (!course) {
            this.showNotification('Course not found', 'error');
            return;
        }
        
        const videoCount = course.videoLinks ? course.videoLinks.length : 0;
        const duration = course.totalDuration || 'Duration varies';
        const category = course.category || 'General';
        
        // Create preview modal
        const modal = document.createElement('div');
        modal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(0, 0, 0, 0.8);
            z-index: 2000;
            display: flex;
            align-items: center;
            justify-content: center;
            backdrop-filter: blur(5px);
        `;
        
        modal.innerHTML = `
            <div style="
                background: white;
                border-radius: 16px;
                max-width: 600px;
                width: 90%;
                max-height: 80vh;
                overflow-y: auto;
                padding: 0;
                box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
            ">
                <div style="
                    background: linear-gradient(135deg, #3b82f6, #1e40af);
                    color: white;
                    padding: 24px;
                    border-radius: 16px 16px 0 0;
                ">
                    <h3 style="margin: 0 0 8px 0; font-size: 1.5rem;">${course.title}</h3>
                    <p style="margin: 0; opacity: 0.9;">${category} • ${videoCount} videos • ${duration}</p>
                </div>
                
                <div style="padding: 24px;">
                    <p style="color: #374151; line-height: 1.6; margin-bottom: 20px;">
                        ${course.description}
                    </p>
                    
                    ${course.videoLinks && course.videoLinks.length > 0 ? `
                        <h4 style="color: #1f2937; margin-bottom: 12px;">Course Content</h4>
                        <div style="max-height: 300px; overflow-y: auto;">
                            ${course.videoLinks.map((video, index) => `
                                <div style="
                                    display: flex;
                                    align-items: center;
                                    padding: 12px;
                                    border: 1px solid #e5e7eb;
                                    border-radius: 8px;
                                    margin-bottom: 8px;
                                    background: #f9fafb;
                                ">
                                    <div style="
                                        background: #3b82f6;
                                        color: white;
                                        width: 24px;
                                        height: 24px;
                                        border-radius: 50%;
                                        display: flex;
                                        align-items: center;
                                        justify-content: center;
                                        font-size: 12px;
                                        font-weight: 600;
                                        margin-right: 12px;
                                    ">${index + 1}</div>
                                    <div>
                                        <div style="font-weight: 500; color: #1f2937;">${video.title}</div>
                                        <div style="color: #6b7280; font-size: 0.875rem;">
                                            ${video.duration || 'Duration varies'}
                                        </div>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    ` : ''}
                    
                    <div style="display: flex; gap: 12px; margin-top: 24px; justify-content: flex-end;">
                        <button onclick="document.body.removeChild(this.closest('[style*=\"position: fixed\"]'))" 
                                style="
                                    background: #6b7280;
                                    color: white;
                                    border: none;
                                    padding: 10px 20px;
                                    border-radius: 8px;
                                    cursor: pointer;
                                    font-weight: 500;
                                ">Close</button>
                        <button onclick="studentDashboard.enrollInCourse('${courseId}'); document.body.removeChild(this.closest('[style*=\"position: fixed\"]'))" 
                                style="
                                    background: #3b82f6;
                                    color: white;
                                    border: none;
                                    padding: 10px 20px;
                                    border-radius: 8px;
                                    cursor: pointer;
                                    font-weight: 500;
                                ">Enroll Now</button>
                    </div>
                </div>
            </div>
        `;
        
        // Close modal when clicking outside
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                document.body.removeChild(modal);
            }
        });
        
        document.body.appendChild(modal);
    }

    viewProgress(courseId) {
        const course = this.courses.find(c => c._id === courseId);
        const enrollment = this.getEnrollment(courseId);
        
        if (!enrollment || !course) {
            this.showNotification('Course progress not found', 'error');
            return;
        }
        
        const enrolledDate = new Date(enrollment.enrolledAt).toLocaleDateString();
        const progress = enrollment.progress || 0;
        const videosWatched = Math.floor((progress / 100) * course.videoLinks.length);
        
        alert(`📈 Progress Report\n\n📚 Course: ${course.title}\n📅 Enrolled: ${enrolledDate}\n📊 Progress: ${progress}%\n🎥 Videos Watched: ${videosWatched}/${course.videoLinks.length}\n\n${progress === 100 ? '🎉 Congratulations! Course completed!' : '💪 Keep learning to complete this course!'}`);
    }

    showNotification(message, type = 'info') {
        // Create or update notification
        let notification = document.getElementById('notification');
        if (!notification) {
            notification = document.createElement('div');
            notification.id = 'notification';
            notification.style.cssText = `
                position: fixed;
                top: 20px;
                right: 20px;
                padding: 16px 20px;
                border-radius: 8px;
                color: white;
                font-weight: 500;
                z-index: 1000;
                max-width: 400px;
                opacity: 0;
                transform: translateY(-10px);
                transition: all 0.3s ease;
            `;
            document.body.appendChild(notification);
        }

        // Set style based on type
        const colors = {
            success: '#059669',
            error: '#dc2626',
            info: '#3b82f6',
            warning: '#d97706'
        };
        
        notification.style.backgroundColor = colors[type] || colors.info;
        notification.textContent = message;
        
        // Show notification
        setTimeout(() => {
            notification.style.opacity = '1';
            notification.style.transform = 'translateY(0)';
        }, 100);
        
        // Hide after 4 seconds
        setTimeout(() => {
            notification.style.opacity = '0';
            notification.style.transform = 'translateY(-10px)';
        }, 4000);
    }

    downloadCertificate(filename) {
        // Open certificate in new window
        window.open(`http://localhost:3000/api/certificates/download/${filename}`, '_blank');
    }
}

// Global instance
let studentDashboard;

// Initialize dashboard when DOM loads
document.addEventListener('DOMContentLoaded', () => {
    studentDashboard = new StudentDashboard();
});