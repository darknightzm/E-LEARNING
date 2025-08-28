// Authentication module
class Auth {
    constructor() {
        this.baseUrl = null;
        this.token = sessionStorage.getItem('token');
        this.user = this.getStoredUser();
        this.initializeBaseUrl();
    }

    async initializeBaseUrl() {
        // Try to get server info from file first
        try {
            const response = await fetch('/server-info.json');
            if (response.ok) {
                const serverInfo = await response.json();
                this.baseUrl = serverInfo.apiUrl;
                console.log('🔗 Using dynamic API URL:', this.baseUrl);
                return;
            }
        } catch (e) {
            console.log('📝 No server info file found, trying to detect server...');
        }

        // Fallback: try common ports
        const commonPorts = [5000, 5001, 5002, 5003, 3000, 3001, 8000, 8080];
        
        for (const port of commonPorts) {
            try {
                const testUrl = `http://localhost:${port}/api/health`;
                const response = await fetch(testUrl, { 
                    method: 'GET',
                    timeout: 2000 // 2 second timeout
                });
                
                if (response.ok) {
                    this.baseUrl = `http://localhost:${port}/api`;
                    console.log(`✅ Found backend server at port ${port}`);
                    return;
                }
            } catch (e) {
                // Port not available, continue trying
                continue;
            }
        }

        // Ultimate fallback
        this.baseUrl = 'http://localhost:3000/api';
        console.warn('⚠️ Could not detect backend server, using default:', this.baseUrl);
    }

    async ensureBaseUrl() {
        if (!this.baseUrl) {
            await this.initializeBaseUrl();
        }
    }

    getStoredUser() {
        const userString = sessionStorage.getItem('user');
        try {
            return userString ? JSON.parse(userString) : null;
        } catch (e) {
            console.error('Error parsing stored user:', e);
            return null;
        }
    }

    async login(email, password) {
        try {
            console.log('🔑 Attempting login:', { email });
            
            // Ensure we have a base URL
            await this.ensureBaseUrl();
            
            const response = await fetch(`${this.baseUrl}/auth/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify({ email, password })
            });

            console.log('📡 Response status:', response.status);
            
            const data = await response.json();
            console.log('📦 Response data:', data);

            if (!response.ok) {
                throw new Error(data.message || `HTTP error! status: ${response.status}`);
            }

            // Store token and user data
            this.token = data.token;
            this.user = data.user;
            
            sessionStorage.setItem('token', this.token);
            sessionStorage.setItem('user', JSON.stringify(this.user));

            console.log('✅ Login successful:', this.user);
            return this.user;
        } catch (error) {
            console.error('❌ Login error:', error);
            throw error;
        }
    }

    logout() {
        this.token = null;
        this.user = null;
        sessionStorage.removeItem('token');
        sessionStorage.removeItem('user');
        window.location.href = '/';
    }

    isAuthenticated() {
        return !!(this.token && this.user);
    }

    getAuthHeaders() {
        return this.token ? { 'Authorization': `Bearer ${this.token}` } : {};
    }

    async apiCall(endpoint, options = {}) {
        // Ensure we have a base URL
        await this.ensureBaseUrl();
        
        const url = `${this.baseUrl}${endpoint}`;
        const config = {
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                ...this.getAuthHeaders(),
                ...options.headers
            },
            ...options
        };

        try {
            const response = await fetch(url, config);
            const data = await response.json();

            if (!response.ok) {
                if (response.status === 401) {
                    // Token expired or invalid
                    this.logout();
                    return;
                }
                throw new Error(data.message || `HTTP error! status: ${response.status}`);
            }

            return data;
        } catch (error) {
            console.error(`API call failed: ${endpoint}`, error);
            throw error;
        }
    }
}

// Global auth instance
const auth = new Auth();