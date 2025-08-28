// Admin Dashboard Logic
class AdminDashboard {
    constructor() {
        this.init();
    }

    async init() {
        // Check authentication
        if (!auth.isAuthenticated() || auth.user.role !== 'admin') {
            window.location.href = '/';
            return;
        }

        // Initialize UI
        this.initializeUI();
        
        // Load dashboard data
        await this.loadDashboardData();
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
            logoutBtn.addEventListener('click', () => {
                auth.logout();
            });
        }
    }

    async loadDashboardData() {
        try {
            // Load user stats
            await this.loadUserStats();
            
            // Load courses count
            await this.loadCoursesCount();
            
            // Load recent activity (placeholder)
            this.loadRecentActivity();
        } catch (error) {
            console.error('Error loading dashboard data:', error);
        }
    }

    async loadUserStats() {
        try {
            const stats = await auth.apiCall('/users/stats');
            
            document.getElementById('totalUsers').textContent = stats.totalUsers || 0;
            document.getElementById('activeUsers').textContent = stats.activeUsers || 0;
            document.getElementById('newUsers').textContent = stats.newUsersThisMonth || 0;
        } catch (error) {
            console.error('Error loading user stats:', error);
            // Set default values on error
            document.getElementById('totalUsers').textContent = '0';
            document.getElementById('activeUsers').textContent = '0';
            document.getElementById('newUsers').textContent = '0';
        }
    }

    async loadCoursesCount() {
        try {
            const courses = await auth.apiCall('/courses');
            document.getElementById('totalCourses').textContent = courses.length || 0;
        } catch (error) {
            console.error('Error loading courses:', error);
            document.getElementById('totalCourses').textContent = '0';
        }
    }

    loadRecentActivity() {
        const activityDiv = document.getElementById('recentActivity');
        
        // Placeholder recent activity
        const activities = [
            '👤 New user registered: john.smith@spectrumcredit.com',
            '📚 Course "Financial Planning" updated',
            '🎓 Certificate uploaded for Sarah Johnson',
            '👥 5 new students enrolled this week'
        ];

        activityDiv.innerHTML = activities.map(activity => 
            `<div style="padding: 8px 0; border-bottom: 1px solid #f3f4f6; color: #6b7280;">${activity}</div>`
        ).join('');
    }
}

// Initialize dashboard when DOM loads
document.addEventListener('DOMContentLoaded', () => {
    new AdminDashboard();
});