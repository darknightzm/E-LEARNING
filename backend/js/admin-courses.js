// Admin Course Management
class AdminCourses {
    constructor() {
        this.courses = [];
        this.editingCourse = null;
        this.init();
    }

    async init() {
        // Check authentication
        if (!auth.isAuthenticated() || auth.user.role !== 'admin') {
            window.location.href = '/';
            return;
        }

        this.initializeUI();
        await this.loadCourses();
    }

    initializeUI() {
        // Set user name
        const userName = document.getElementById('userName');
        if (userName && auth.user) {
            userName.textContent = `${auth.user.firstName} ${auth.user.lastName}`;
        }

        // Logout button
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => auth.logout());
        }

        // Form submission
        const courseForm = document.getElementById('courseForm');
        if (courseForm) {
            courseForm.addEventListener('submit', (e) => this.handleFormSubmit(e));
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

    renderCourses() {
        const container = document.getElementById('coursesContainer');
        
        if (!this.courses.length) {
            container.innerHTML = '<p style="color: #6b7280;">No courses created yet.</p>';
            return;
        }

        const coursesHtml = this.courses.map(course => `
            <div class="course-card" style="margin-bottom: 20px;">
                <div class="course-header">
                    <h4 class="course-title">${course.title}</h4>
                    <div class="course-meta">
                        ${course.category || 'General'} • 
                        ${course.videoLinks ? course.videoLinks.length : 0} videos • 
                        ${course.enrolledStudents ? course.enrolledStudents.length : 0} students enrolled
                    </div>
                </div>
                <div class="course-body">
                    <p class="course-description">${course.description}</p>
                    
                    ${course.videoLinks && course.videoLinks.length > 0 ? `
                        <div class="course-videos" style="margin: 12px 0;">
                            <h5 style="font-size: 14px; color: #374151; margin-bottom: 8px;">Videos:</h5>
                            <ul class="video-list">
                                ${course.videoLinks.map((video, index) => `
                                    <li class="video-item">
                                        ${index + 1}. ${video.title} 
                                        ${video.duration ? `(${video.duration})` : ''}
                                    </li>
                                `).join('')}
                            </ul>
                        </div>
                    ` : ''}
                    
                    <div style="display: flex; gap: 8px; justify-content: flex-end; margin-top: 16px;">
                        <button class="btn btn-secondary btn-small" onclick="adminCourses.editCourse('${course._id}')">Edit</button>
                        <button class="btn btn-danger btn-small" onclick="adminCourses.deleteCourse('${course._id}')">Delete</button>
                        <button class="btn btn-small" onclick="adminCourses.toggleCourseStatus('${course._id}', ${course.isActive})">
                            ${course.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                    </div>
                </div>
            </div>
        `).join('');

        container.innerHTML = coursesHtml;
    }

    async handleFormSubmit(e) {
        e.preventDefault();
        
        const formData = new FormData(e.target);
        const courseData = {
            title: formData.get('title'),
            description: formData.get('description'),
            category: formData.get('category') || 'General',
            videoLinks: this.getVideoLinksFromForm(formData),
            isActive: true
        };

        try {
            let response;
            if (this.editingCourse) {
                response = await auth.apiCall(`/courses/${this.editingCourse}`, {
                    method: 'PUT',
                    body: JSON.stringify(courseData)
                });
                alert('Course updated successfully!');
                this.editingCourse = null;
            } else {
                response = await auth.apiCall('/courses', {
                    method: 'POST',
                    body: JSON.stringify(courseData)
                });
                alert('Course created successfully!');
            }

            this.resetForm();
            await this.loadCourses();
        } catch (error) {
            console.error('Error saving course:', error);
            alert('Error saving course: ' + error.message);
        }
    }

    getVideoLinksFromForm(formData) {
        const titles = formData.getAll('videoTitle[]');
        const urls = formData.getAll('videoUrl[]');
        const durations = formData.getAll('videoDuration[]');

        return titles.map((title, index) => ({
            title: title.trim(),
            url: urls[index].trim(),
            duration: durations[index].trim() || '15 minutes',
            order: index
        })).filter(video => video.title && video.url);
    }

    async editCourse(courseId) {
        const course = this.courses.find(c => c._id === courseId);
        if (!course) return;

        this.editingCourse = courseId;

        // Populate form
        document.getElementById('courseTitle').value = course.title;
        document.getElementById('courseDescription').value = course.description;
        document.getElementById('courseCategory').value = course.category || '';

        // Clear and populate video inputs
        const container = document.getElementById('videoInputs');
        container.innerHTML = '';

        if (course.videoLinks && course.videoLinks.length > 0) {
            course.videoLinks.forEach(video => {
                this.addVideoInput(video.title, video.url, video.duration);
            });
        } else {
            this.addVideoInput();
        }

        // Update form title
        document.querySelector('.form-container h3').textContent = 'Edit Course';
        document.querySelector('button[type="submit"]').textContent = 'Update Course';

        // Scroll to form
        document.querySelector('.form-container').scrollIntoView({ behavior: 'smooth' });
    }

    async deleteCourse(courseId) {
        if (!confirm('Are you sure you want to delete this course? This action cannot be undone.')) {
            return;
        }

        try {
            await auth.apiCall(`/courses/${courseId}`, { method: 'DELETE' });
            alert('Course deleted successfully!');
            await this.loadCourses();
        } catch (error) {
            console.error('Error deleting course:', error);
            alert('Error deleting course: ' + error.message);
        }
    }

    async toggleCourseStatus(courseId, currentStatus) {
        try {
            await auth.apiCall(`/courses/${courseId}`, {
                method: 'PUT',
                body: JSON.stringify({ isActive: !currentStatus })
            });
            
            await this.loadCourses();
        } catch (error) {
            console.error('Error toggling course status:', error);
            alert('Error updating course status: ' + error.message);
        }
    }

    resetForm() {
        document.getElementById('courseForm').reset();
        this.editingCourse = null;
        
        // Reset form title
        document.querySelector('.form-container h3').textContent = 'Add New Course';
        document.querySelector('button[type="submit"]').textContent = 'Save Course';

        // Reset video inputs to one empty input
        const container = document.getElementById('videoInputs');
        container.innerHTML = `
            <div class="video-input-group">
                <input type="text" placeholder="Video Title" name="videoTitle[]" required>
                <input type="url" placeholder="Video URL (YouTube/Vimeo)" name="videoUrl[]" required>
                <input type="text" placeholder="Duration" name="videoDuration[]">
                <button type="button" class="btn btn-danger btn-small" onclick="removeVideoInput(this)">Remove</button>
            </div>
        `;
    }

    addVideoInput(title = '', url = '', duration = '') {
        const container = document.getElementById('videoInputs');
        const videoDiv = document.createElement('div');
        videoDiv.className = 'video-input-group';
        videoDiv.innerHTML = `
            <input type="text" placeholder="Video Title" name="videoTitle[]" value="${title}" required>
            <input type="url" placeholder="Video URL (YouTube/Vimeo)" name="videoUrl[]" value="${url}" required>
            <input type="text" placeholder="Duration" name="videoDuration[]" value="${duration}">
            <button type="button" class="btn btn-danger btn-small" onclick="removeVideoInput(this)">Remove</button>
        `;
        container.appendChild(videoDiv);
    }
}

// Global functions for inline event handlers
function addVideoInput() {
    adminCourses.addVideoInput();
}

function removeVideoInput(button) {
    const container = document.getElementById('videoInputs');
    if (container.children.length > 1) {
        button.closest('.video-input-group').remove();
    } else {
        alert('At least one video is required for a course.');
    }
}

function resetForm() {
    adminCourses.resetForm();
}

// Global instance
let adminCourses;

// Initialize when DOM loads
document.addEventListener('DOMContentLoaded', () => {
    adminCourses = new AdminCourses();
});