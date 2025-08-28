// Admin User Management
class AdminUsers {
    constructor() {
        this.users = [];
        this.stats = {};
        this.init();
    }

    async init() {
        // Check authentication
        if (!auth.isAuthenticated() || auth.user.role !== 'admin') {
            window.location.href = '/';
            return;
        }

        this.initializeUI();
        await this.loadData();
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

        // File upload functionality
        this.initializeFileUpload();
    }

    initializeFileUpload() {
        const uploadArea = document.getElementById('uploadArea');
        const fileInput = document.getElementById('fileInput');

        // Drag and drop
        uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadArea.classList.add('dragover');
        });

        uploadArea.addEventListener('dragleave', (e) => {
            e.preventDefault();
            uploadArea.classList.remove('dragover');
        });

        uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadArea.classList.remove('dragover');
            
            const files = e.dataTransfer.files;
            if (files.length > 0) {
                this.handleFileUpload(files[0]);
            }
        });

        // File input change
        fileInput.addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                this.handleFileUpload(e.target.files[0]);
            }
        });

        // Click to upload
        uploadArea.addEventListener('click', () => {
            fileInput.click();
        });
    }

    async handleFileUpload(file) {
        // Validate file type
        const validTypes = ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.ms-excel'];
        if (!validTypes.includes(file.type) && !file.name.match(/\.(xlsx|xls)$/i)) {
            alert('Please select a valid Excel file (.xlsx or .xls)');
            return;
        }

        // Show progress
        this.showUploadProgress();

        try {
            const formData = new FormData();
            formData.append('users', file);

            // Simulate progress
            this.updateProgress(30, 'Uploading file...');

            const response = await fetch('http://localhost:3000/api/users/bulk-upload', {
                method: 'POST',
                headers: {
                    ...auth.getAuthHeaders()
                },
                body: formData
            });

            this.updateProgress(70, 'Processing data...');

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || 'Upload failed');
            }

            this.updateProgress(100, 'Upload complete!');

            setTimeout(() => {
                alert(`Successfully uploaded ${result.usersCreated || 0} users!`);
                this.hideUploadProgress();
                this.loadData(); // Refresh data
            }, 1000);

        } catch (error) {
            console.error('Upload error:', error);
            alert('Upload failed: ' + error.message);
            this.hideUploadProgress();
        }
    }

    showUploadProgress() {
        document.getElementById('uploadProgress').classList.remove('hidden');
    }

    hideUploadProgress() {
        document.getElementById('uploadProgress').classList.add('hidden');
        document.getElementById('progressBar').style.width = '0%';
    }

    updateProgress(percent, message) {
        document.getElementById('progressBar').style.width = percent + '%';
        document.getElementById('uploadStatus').textContent = message;
    }

    async loadData() {
        try {
            // Load users and stats in parallel
            await Promise.all([
                this.loadUsers(),
                this.loadStats()
            ]);
        } catch (error) {
            console.error('Error loading data:', error);
        }
    }

    async loadUsers() {
        try {
            this.users = await auth.apiCall('/users');
            this.renderUsers();
        } catch (error) {
            console.error('Error loading users:', error);
            document.getElementById('usersContainer').innerHTML = 
                '<p style="color: #dc2626;">Error loading users. Please refresh the page.</p>';
        }
    }

    async loadStats() {
        try {
            this.stats = await auth.apiCall('/users/stats');
            this.renderStats();
        } catch (error) {
            console.error('Error loading stats:', error);
            // Set default values
            this.stats = { totalUsers: 0, activeUsers: 0, newUsersThisMonth: 0 };
            this.renderStats();
        }
    }

    renderStats() {
        document.getElementById('totalUsers').textContent = this.stats.totalUsers || 0;
        document.getElementById('activeUsers').textContent = this.stats.activeUsers || 0;
        document.getElementById('newUsers').textContent = this.stats.newUsersThisMonth || 0;
        
        // Calculate enrolled users (placeholder)
        const enrolledCount = this.users.filter(user => 
            user.enrolledCourses && user.enrolledCourses.length > 0
        ).length;
        document.getElementById('enrolledUsers').textContent = enrolledCount;
    }

    renderUsers() {
        const container = document.getElementById('usersContainer');
        
        if (!this.users.length) {
            container.innerHTML = '<p style="color: #6b7280;">No students found. Upload some users to get started.</p>';
            return;
        }

        const usersTableHtml = `
            <table class="users-table">
                <thead>
                    <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Employee ID</th>
                        <th>Enrolled Courses</th>
                        <th>Status</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${this.users.map(user => `
                        <tr>
                            <td>
                                <strong>${user.firstName} ${user.lastName}</strong>
                            </td>
                            <td>${user.email}</td>
                            <td>${user.employeeId || 'N/A'}</td>
                            <td>${user.enrolledCourses ? user.enrolledCourses.length : 0} courses</td>
                            <td>
                                <span class="status-badge status-active">Active</span>
                            </td>
                            <td>
                                <div class="user-actions">
                                    <button class="btn btn-small btn-secondary" onclick="adminUsers.viewUser('${user._id}')">View</button>
                                    <button class="btn btn-small btn-secondary" onclick="adminUsers.resetPassword('${user._id}')">Reset Password</button>
                                </div>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;

        container.innerHTML = usersTableHtml;
    }

    viewUser(userId) {
        const user = this.users.find(u => u._id === userId);
        if (!user) return;

        const enrolledCourses = user.enrolledCourses || [];
        const coursesText = enrolledCourses.length > 0 
            ? enrolledCourses.map(enrollment => `Course ID: ${enrollment.courseId}, Progress: ${enrollment.progress || 0}%`).join('\n')
            : 'No enrolled courses';

        alert(`User Details:\n\nName: ${user.firstName} ${user.lastName}\nEmail: ${user.email}\nEmployee ID: ${user.employeeId}\nRegistered: ${new Date(user.createdAt || Date.now()).toLocaleDateString()}\n\nEnrolled Courses:\n${coursesText}`);
    }

    async resetPassword(userId) {
        const user = this.users.find(u => u._id === userId);
        if (!user) return;

        const newPassword = prompt(`Reset password for ${user.firstName} ${user.lastName}?\n\nEnter new password:`, 'password123');
        if (!newPassword) return;

        try {
            await auth.apiCall(`/users/${userId}/reset-password`, {
                method: 'POST',
                body: JSON.stringify({ newPassword })
            });
            
            alert('Password reset successfully!');
        } catch (error) {
            console.error('Error resetting password:', error);
            alert('Error resetting password: ' + error.message);
        }
    }
}

// Global instance
let adminUsers;

// Initialize when DOM loads
document.addEventListener('DOMContentLoaded', () => {
    adminUsers = new AdminUsers();
});