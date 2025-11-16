/**
 * API wrapper for ERLC Database backend communication
 */

const API_BASE = '/api';

// API response handler
async function apiRequest(endpoint, options = {}) {
    const url = `${API_BASE}${endpoint}`;
    const config = {
        headers: {
            'Content-Type': 'application/json',
            ...options.headers
        },
        ...options
    };

    // Add auth token if available
    const user = Utils.getStorage('user');
    if (user) {
        config.headers['Authorization'] = `Bearer ${user.token}`;
    }

    try {
        const response = await fetch(url, config);

        if (!response.ok) {
            const error = await response.json().catch(() => ({ message: 'Network error' }));
            throw new Error(error.message || `HTTP ${response.status}`);
        }

        return await response.json();
    } catch (error) {
        console.error('API request failed:', error);
        throw error;
    }
}

// Authentication API
const AuthAPI = {
    async login(callsign, password) {
        return apiRequest('/login', {
            method: 'POST',
            body: JSON.stringify({ callsign, password })
        });
    },

    async logout() {
        return apiRequest('/logout', {
            method: 'POST'
        });
    },

    async changePassword(currentPassword, newPassword) {
        return apiRequest('/change-password', {
            method: 'POST',
            body: JSON.stringify({ currentPassword, newPassword })
        });
    },

    async getSession() {
        return apiRequest('/session');
    }
};

// Users API
const UsersAPI = {
    async getUsers(filters = {}) {
        const params = new URLSearchParams();
        Object.keys(filters).forEach(key => {
            if (filters[key]) params.append(key, filters[key]);
        });
        return apiRequest(`/users?${params}`);
    },

    async getUser(callsign) {
        return apiRequest(`/users/${callsign}`);
    },

    async createUser(userData) {
        return apiRequest('/users', {
            method: 'POST',
            body: JSON.stringify(userData)
        });
    },

    async updateUser(callsign, userData) {
        return apiRequest(`/users/${callsign}`, {
            method: 'PUT',
            body: JSON.stringify(userData)
        });
    },

    async deleteUser(callsign) {
        return apiRequest(`/users/${callsign}`, {
            method: 'DELETE'
        });
    },

    async resetPassword(callsign) {
        return apiRequest(`/users/${callsign}/reset-password`, {
            method: 'POST'
        });
    }
};

// Weapons API
const WeaponsAPI = {
    async getWeapons(filters = {}) {
        const params = new URLSearchParams();
        Object.keys(filters).forEach(key => {
            if (filters[key]) params.append(key, filters[key]);
        });
        return apiRequest(`/weapons?${params}`);
    },

    async getWeapon(id) {
        return apiRequest(`/weapons/${id}`);
    },

    async createWeapon(weaponData) {
        return apiRequest('/weapons', {
            method: 'POST',
            body: JSON.stringify(weaponData)
        });
    },

    async updateWeapon(id, weaponData) {
        return apiRequest(`/weapons/${id}`, {
            method: 'PUT',
            body: JSON.stringify(weaponData)
        });
    },

    async deleteWeapon(id) {
        return apiRequest(`/weapons/${id}`, {
            method: 'DELETE'
        });
    },

    async issueWeapon(id, callsign, notes) {
        return apiRequest(`/weapons/${id}/issue`, {
            method: 'POST',
            body: JSON.stringify({ callsign, notes })
        });
    },

    async returnWeapon(id, notes) {
        return apiRequest(`/weapons/${id}/return`, {
            method: 'POST',
            body: JSON.stringify({ notes })
        });
    }
};

// Vehicles API
const VehiclesAPI = {
    async getVehicles(filters = {}) {
        const params = new URLSearchParams();
        Object.keys(filters).forEach(key => {
            if (filters[key]) params.append(key, filters[key]);
        });
        return apiRequest(`/vehicles?${params}`);
    },

    async getVehicle(unit) {
        return apiRequest(`/vehicles/${unit}`);
    },

    async createVehicle(vehicleData) {
        return apiRequest('/vehicles', {
            method: 'POST',
            body: JSON.stringify(vehicleData)
        });
    },

    async updateVehicle(unit, vehicleData) {
        return apiRequest(`/vehicles/${unit}`, {
            method: 'PUT',
            body: JSON.stringify(vehicleData)
        });
    },

    async deleteVehicle(unit) {
        return apiRequest(`/vehicles/${unit}`, {
            method: 'DELETE'
        });
    },

    async assignVehicle(unit, callsign, notes) {
        return apiRequest(`/vehicles/${unit}/assign`, {
            method: 'POST',
            body: JSON.stringify({ callsign, notes })
        });
    },

    async unassignVehicle(unit, notes) {
        return apiRequest(`/vehicles/${unit}/unassign`, {
            method: 'POST',
            body: JSON.stringify({ notes })
        });
    }
};

// Logs API
const LogsAPI = {
    async getLogs(filters = {}) {
        const params = new URLSearchParams();
        Object.keys(filters).forEach(key => {
            if (filters[key]) params.append(key, filters[key]);
        });
        return apiRequest(`/logs?${params}`);
    },

    async getLogStats() {
        return apiRequest('/logs/stats');
    },

    async getLogActors() {
        return apiRequest('/logs/actors');
    },

    async getLogActions() {
        return apiRequest('/logs/actions');
    }
};

// Export API modules
window.API = {
    Auth: AuthAPI,
    Users: UsersAPI,
    Weapons: WeaponsAPI,
    Vehicles: VehiclesAPI,
    Logs: LogsAPI
};
