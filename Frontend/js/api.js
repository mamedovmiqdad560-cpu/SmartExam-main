const API_BASE = 'http://localhost:5000/api';

const api = {
    async request(endpoint, options = {}) {
        const token = localStorage.getItem('token');
        const headers = {
            'Content-Type': 'application/json',
            ...(token && { 'Authorization': `Bearer ${token}` }),
            ...options.headers
        };

        try {
            console.log(`API Request: ${options.method} ${endpoint}`, options.body);
            const response = await fetch(`${API_BASE}${endpoint}`, {
                ...options,
                headers
            });

            if (response.status === 401) {
                auth.logout();
                throw new Error('Session expired. Please login again.');
            }

            if (!response.ok) {
                let errorMessage = `Request failed with status ${response.status}`;
                try {
                    const text = await response.text();
                    if (text) {
                        const err = JSON.parse(text);
                        errorMessage = err.message || errorMessage;
                    }
                } catch (e) {
                    // Fallback if not JSON
                }
                throw new Error(errorMessage);
            }

            if (response.status === 204) return null;
            const text = await response.text();
            if (!text) return null;
            const data = JSON.parse(text);
            console.log(`API Response from ${endpoint}:`, data);
            return data;
        } catch (error) {
            console.error(`API Error on ${endpoint}:`, error);
            if (error.name === 'TypeError' && error.message.includes('fetch')) {
                throw new Error('Network error: Cannot connect to the server. Please ensure the backend is running.');
            }
            throw error;
        }
    },

    get(endpoint) { return this.request(endpoint, { method: 'GET' }); },
    post(endpoint, body) { return this.request(endpoint, { method: 'POST', body: JSON.stringify(body) }); },
    put(endpoint, body) { return this.request(endpoint, { method: 'PUT', body: JSON.stringify(body) }); },
    delete(endpoint) { return this.request(endpoint, { method: 'DELETE' }); }
};
