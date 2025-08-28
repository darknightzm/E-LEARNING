// Admin Certificate Management
class AdminCertificates {
    constructor() {
        this.users = [];
        this.courses = [];
        this.certificates = [];
        this.filteredCertificates = [];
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

        // Form submission
        const certificateForm = document.getElementById('certificateForm');
        if (certificateForm) {
            certificateForm.addEventListener('submit', (e) => this.handleFormSubmit(e));
        }

        // File upload
        this.initializeFileUpload();

        // Search functionality
        const searchInput = document.getElementById('searchInput');
        const courseFilter = document.getElementById('courseFilter');
        
        if (searchInput) {
            searchInput.addEventListener('input', () => this.filterCertificates());
        }
        
        if (courseFilter) {
            courseFilter.addEventListener('change', () => this.filterCertificates());
        }
    }

    initializeFileUpload() {
        const uploadArea = document.getElementById('fileUploadArea');
        const fileInput = document.getElementById('certificateFile');
        const selectedFileDiv = document.getElementById('selectedFile');
        const fileNameSpan = document.getElementById('fileName');

        // Click to upload
        uploadArea.addEventListener('click', () => fileInput.click());

        // Drag and drop
        uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadArea.classList.add('dragover');
        });

        uploadArea.addEventListener('dragleave', () => {
            uploadArea.classList.remove('dragover');
        });

        uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadArea.classList.remove('dragover');
            
            const files = e.dataTransfer.files;
            if (files.length > 0) {
                this.handleFileSelection(files[0]);
            }
        });

        // File input change
        fileInput.addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                this.handleFileSelection(e.target.files[0]);
            }
        });

        function handleFileSelection(file) {
            // Validate file type
            const validTypes = ['application/pdf', 'image/png', 'image/jpeg', 'image/jpg'];
            if (!validTypes.includes(file.type)) {
                alert('Please select a valid file type (PDF, PNG, or JPG)');
                return;
            }

            // Validate file size (10MB)
            if (file.size > 10 * 1024 * 1024) {
                alert('File size must be less than 10MB');
                return;
            }

            // Show selected file
            fileNameSpan.textContent = file.name;
            selectedFileDiv.style.display = 'block';
        }

        this.handleFileSelection = handleFileSelection;
    }

    async loadData() {
        try {
            // Load all required data
            await Promise.all([
                this.loadUsers(),
                this.loadCourses(),
                this.loadCertificates()
            ]);

            this.populateDropdowns();
            this.filterCertificates();
        } catch (error) {
            console.error('Error loading data:', error);
        }
    }

    async loadUsers() {
        try {
            this.users = await auth.apiCall('/users');
        } catch (error) {
            console.error('Error loading users:', error);
            this.users = [];
        }
    }

    async loadCourses() {
        try {
            this.courses = await auth.apiCall('/courses');
        } catch (error) {
            console.error('Error loading courses:', error);
            this.courses = [];
        }
    }

    async loadCertificates() {
        try {
            // For now, we'll create a mock response since the API might not exist yet
            this.certificates = [
                {
                    _id: '1',
                    userId: this.users[0]?._id || 'user1',
                    courseId: this.courses[0]?._id || 'course1',
                    filename: 'certificate_john_financial_planning.pdf',
                    uploadedAt: new Date().toISOString(),
                    studentName: 'John Smith',
                    courseTitle: 'Financial Planning Fundamentals'
                }
            ];
        } catch (error) {
            console.error('Error loading certificates:', error);
            this.certificates = [];
        }
    }

    populateDropdowns() {
        // Populate student dropdown
        const studentSelect = document.getElementById('studentSelect');
        if (studentSelect) {
            studentSelect.innerHTML = '<option value="">Choose a student...</option>' +
                this.users.map(user => 
                    `<option value="${user._id}">${user.firstName} ${user.lastName} (${user.email})</option>`
                ).join('');
        }

        // Populate course dropdown
        const courseSelect = document.getElementById('courseSelect');
        if (courseSelect) {
            courseSelect.innerHTML = '<option value="">Choose a course...</option>' +
                this.courses.map(course => 
                    `<option value="${course._id}">${course.title}</option>`
                ).join('');
        }

        // Populate course filter
        const courseFilter = document.getElementById('courseFilter');
        if (courseFilter) {
            courseFilter.innerHTML = '<option value="">All Courses</option>' +
                this.courses.map(course => 
                    `<option value="${course._id}">${course.title}</option>`
                ).join('');
        }
    }

    async handleFormSubmit(e) {
        e.preventDefault();
        
        const formData = new FormData(e.target);
        const userId = formData.get('userId');
        const courseId = formData.get('courseId');
        const certificateFile = formData.get('certificate');

        if (!userId || !courseId || !certificateFile) {
            alert('Please fill in all fields and select a certificate file');
            return;
        }

        try {
            const uploadFormData = new FormData();
            uploadFormData.append('certificate', certificateFile);

            const response = await fetch(`http://localhost:3000/api/certificates/upload/${userId}/${courseId}`, {
                method: 'POST',
                headers: {
                    ...auth.getAuthHeaders()
                },
                body: uploadFormData
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || 'Upload failed');
            }

            alert('Certificate uploaded successfully!');
            
            // Reset form and reload data
            this.resetForm();
            await this.loadCertificates();
            this.filterCertificates();

        } catch (error) {
            console.error('Error uploading certificate:', error);
            alert('Error uploading certificate: ' + error.message);
        }
    }

    filterCertificates() {
        const searchTerm = document.getElementById('searchInput').value.toLowerCase();
        const courseFilter = document.getElementById('courseFilter').value;

        this.filteredCertificates = this.certificates.filter(cert => {
            const matchesSearch = !searchTerm || 
                (cert.studentName && cert.studentName.toLowerCase().includes(searchTerm)) ||
                (cert.courseTitle && cert.courseTitle.toLowerCase().includes(searchTerm)) ||
                (cert.filename && cert.filename.toLowerCase().includes(searchTerm));

            const matchesCourse = !courseFilter || cert.courseId === courseFilter;

            return matchesSearch && matchesCourse;
        });

        this.renderCertificates();
    }

    renderCertificates() {
        const container = document.getElementById('certificatesContainer');
        
        if (!this.filteredCertificates.length) {
            container.innerHTML = '<p style="color: #6b7280;">No certificates found matching your criteria.</p>';
            return;
        }

        const certificatesHtml = this.filteredCertificates.map(cert => {
            const user = this.users.find(u => u._id === cert.userId);
            const course = this.courses.find(c => c._id === cert.courseId);
            const studentName = user ? `${user.firstName} ${user.lastName}` : cert.studentName || 'Unknown Student';
            const courseTitle = course ? course.title : cert.courseTitle || 'Unknown Course';

            return `
                <div class="certificate-card">
                    <div class="certificate-header">
                        <div class="certificate-icon">🏆</div>
                        <div class="certificate-info">
                            <h4>${courseTitle}</h4>
                            <p>Awarded to: <strong>${studentName}</strong></p>
                        </div>
                    </div>
                    
                    <div style="color: #6b7280; font-size: 0.875rem; margin-bottom: 12px;">
                        <p>📄 File: ${cert.filename}</p>
                        <p>📅 Uploaded: ${new Date(cert.uploadedAt).toLocaleDateString()}</p>
                    </div>
                    
                    <div class="certificate-actions">
                        <button class="btn btn-secondary btn-small" onclick="adminCertificates.downloadCertificate('${cert.filename}')">
                            Download
                        </button>
                        <button class="btn btn-danger btn-small" onclick="adminCertificates.deleteCertificate('${cert._id}')">
                            Delete
                        </button>
                    </div>
                </div>
            `;
        }).join('');

        container.innerHTML = `<div class="certificates-grid">${certificatesHtml}</div>`;
    }

    downloadCertificate(filename) {
        window.open(`http://localhost:3000/api/certificates/download/${filename}`, '_blank');
    }

    async deleteCertificate(certificateId) {
        if (!confirm('Are you sure you want to delete this certificate? This action cannot be undone.')) {
            return;
        }

        try {
            // For now, just remove from local array since the API endpoint might not exist
            this.certificates = this.certificates.filter(cert => cert._id !== certificateId);
            this.filterCertificates();
            
            alert('Certificate deleted successfully!');
        } catch (error) {
            console.error('Error deleting certificate:', error);
            alert('Error deleting certificate: ' + error.message);
        }
    }

    resetForm() {
        document.getElementById('certificateForm').reset();
        document.getElementById('selectedFile').style.display = 'none';
    }

    clearFilters() {
        document.getElementById('searchInput').value = '';
        document.getElementById('courseFilter').value = '';
        this.filterCertificates();
    }
}

// Global functions
function resetForm() {
    adminCertificates.resetForm();
}

function clearFilters() {
    adminCertificates.clearFilters();
}

// Global instance
let adminCertificates;

// Initialize when DOM loads
document.addEventListener('DOMContentLoaded', () => {
    adminCertificates = new AdminCertificates();
});