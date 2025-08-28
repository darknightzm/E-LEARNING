// Main application logic
class App {
    constructor() {
        this.init();
    }

    init() {
        // Check if user is already authenticated
        if (auth.isAuthenticated()) {
            this.redirectToDashboard();
            return;
        }

        // Initialize login form
        this.initializeLogin();
    }

    initializeLogin() {
        const form = document.getElementById('loginForm');
        const errorDiv = document.getElementById('error-message');
        const loginBtn = document.getElementById('loginBtn');
        const loginText = document.getElementById('loginText');
        const loadingText = document.getElementById('loadingText');

        if (!form) return; // Not on login page

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const formData = new FormData(form);
            const email = formData.get('email');
            const password = formData.get('password');

            console.log('🚀 Form submitted:', { email, passwordLength: password.length });

            // Clear previous errors
            this.hideError();
            
            // Show loading state
            this.setLoadingState(true);

            try {
                const user = await auth.login(email, password);
                console.log('✅ Login successful, redirecting...');
                
                // Redirect based on user role
                this.redirectToDashboard();
            } catch (error) {
                console.error('❌ Login failed:', error);
                this.showError(error.message || 'Login failed. Please try again.');
            } finally {
                this.setLoadingState(false);
            }
        });
    }

    setLoadingState(loading) {
        const loginBtn = document.getElementById('loginBtn');
        const loginText = document.getElementById('loginText');
        const loadingText = document.getElementById('loadingText');

        if (loading) {
            loginBtn.disabled = true;
            loginText.classList.add('hidden');
            loadingText.classList.remove('hidden');
        } else {
            loginBtn.disabled = false;
            loginText.classList.remove('hidden');
            loadingText.classList.add('hidden');
        }
    }

    showError(message) {
        const errorDiv = document.getElementById('error-message');
        if (errorDiv) {
            errorDiv.textContent = message;
            errorDiv.classList.remove('hidden');
        }
    }

    hideError() {
        const errorDiv = document.getElementById('error-message');
        if (errorDiv) {
            errorDiv.classList.add('hidden');
        }
    }

    redirectToDashboard() {
        if (!auth.user) return;
        
        const role = auth.user.role;
        console.log('🚀 Redirecting to dashboard for role:', role);
        
        if (role === 'admin') {
            window.location.href = '/admin-dashboard.html';
        } else {
            window.location.href = '/student-dashboard.html';
        }
    }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new App();
});