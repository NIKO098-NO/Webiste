/**
 * Authentication and session management
 */

let currentUser = null;

// Initialize auth on page load
document.addEventListener('DOMContentLoaded', () => {
    // Check if we're on the login page
    if (window.location.pathname === '/' || window.location.pathname.endsWith('index.html')) {
        initLoginPage();
    } else {
        initMainPage();
    }
});

// Login page initialization
function initLoginPage() {
    const loginForm = document.getElementById('loginForm');
    const errorMessage = document.getElementById('errorMessage');
    const loginText = document.getElementById('loginText');
    const loginSpinner = document.getElementById('loginSpinner');

    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const callsign = document.getElementById('callsign').value.toUpperCase();
        const password = document.getElementById('password').value;

        // Show loading state
        loginText.textContent = 'Logging in...';
        Utils.show(loginSpinner);
        Utils.hide(errorMessage);

        try {
            const response = await API.Auth.login(callsign, password);

            // Store user data
            Utils.setStorage('user', response.user);

            // Redirect to main page
            window.location.href = 'main.html';

        } catch (error) {
            // Show error
            errorMessage.textContent = error.message;
            Utils.show(errorMessage);

            // Reset form
            loginText.textContent = 'Login';
            Utils.hide(loginSpinner);
        }
    });
}

// Main page initialization
function initMainPage() {
    // Check if user is logged in
    const user = Utils.getStorage('user');
    if (!user) {
        window.location.href = 'index.html';
        return;
    }

    currentUser = user;

    // Update UI with user info
    updateUserInfo(user);

    // Show/hide admin link based on permissions
    if (Utils.hasPermission('view_logs')) {
        Utils.show(document.getElementById('adminLink'));
    }

    // Initialize navigation
    initNavigation();

    // Load dashboard by default
    loadDashboard();

    // Logout handler
    document.getElementById('logoutBtn').addEventListener('click', logout);
}

// Update user info in navbar
function updateUserInfo(user) {
    const userInfo = document.getElementById('userInfo');
    userInfo.textContent = `${user.rank} ${user.name} (${user.callsign})`;
}

// Initialize navigation
function initNavigation() {
    // Handle navigation clicks
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const page = link.dataset.page;
            Utils.navigateToPage(page);
        });
    });

    // Handle initial page load from URL hash
    const hash = window.location.hash.substring(1);
    if (hash) {
        Utils.navigateToPage(hash);
    } else {
        Utils.navigateToPage('dashboard');
    }

    // Handle browser back/forward
    window.addEventListener('hashchange', () => {
        const hash = window.location.hash.substring(1);
        if (hash) {
            Utils.navigateToPage(hash);
        }
    });
}

// Load page content
function loadPageContent(page) {
    switch (page) {
        case 'dashboard':
            loadDashboard();
            break;
        case 'roster':
            loadRosterPage();
            break;
        case 'weapons':
            loadWeaponsPage();
            break;
        case 'vehicles':
            loadVehiclesPage();
            break;
        case 'admin':
            loadAdminPage();
            break;
    }
}

// Load dashboard data
async function loadDashboard() {
    try {
        // Load stats
        const [usersResponse, weaponsResponse, vehiclesResponse, logsResponse] = await Promise.all([
            API.Users.getUsers(),
            API.Weapons.getWeapons(),
            API.Vehicles.getVehicles(),
            API.Logs.getLogs({ limit: 10 })
        ]);

        // Update stats
        document.getElementById('totalUsers').textContent = usersResponse.count;
        document.getElementById('totalWeapons').textContent = weaponsResponse.count;
        document.getElementById('totalVehicles').textContent = vehiclesResponse.count;
        document.getElementById('recentLogs').textContent = logsResponse.logs.length;

        // Update recent activity
        const activityList = document.getElementById('recentActivityList');
        if (logsResponse.logs.length > 0) {
            activityList.innerHTML = logsResponse.logs.map(log => `
                <div class="activity-item">
                    <div><strong>${log.action}</strong> by ${log.actorName} (${log.actorRank})</div>
                    <div style="font-size: 0.875rem; color: var(--text-muted); margin-top: 4px;">
                        ${Utils.formatDateTime(log.timestamp)}
                    </div>
                </div>
            `).join('');
        } else {
            activityList.innerHTML = '<div class="activity-item">No recent activity</div>';
        }

    } catch (error) {
        console.error('Failed to load dashboard:', error);
        Utils.showToast('Failed to load dashboard data', 'error');
    }
}

// Logout function
async function logout() {
    try {
        await API.Auth.logout();
    } catch (error) {
        console.warn('Logout API call failed:', error);
    }

    // Clear local storage
    Utils.removeStorage('user');

    // Redirect to login
    window.location.href = 'index.html';
}

// Export functions
window.Auth = {
    initLoginPage,
    initMainPage,
    logout,
    getCurrentUser: () => currentUser
};
