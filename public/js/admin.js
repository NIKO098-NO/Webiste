/**
 * Admin panel functionality (Directors only)
 */

let adminUsersData = [];
let adminLogsData = [];

// Initialize admin page
function initAdminPage() {
    // Check if user has admin permissions
    if (!Utils.hasPermission('view_logs')) {
        document.body.innerHTML = `
            <div style="text-align: center; padding: 2rem;">
                <h1>Access Denied</h1>
                <p>You do not have permission to access the admin panel.</p>
                <button onclick="window.location.href='main.html'" class="btn btn-primary">Return to Dashboard</button>
            </div>
        `;
        return;
    }

    // Set up tab navigation
    document.getElementById('userManagementTab').addEventListener('click', () => switchAdminTab('userManagement'));
    document.getElementById('systemLogsTab').addEventListener('click', () => switchAdminTab('systemLogs'));
    document.getElementById('systemStatsTab').addEventListener('click', () => switchAdminTab('systemStats'));

    // Set up user management buttons
    document.getElementById('addUserAdminBtn').addEventListener('click', showAddUserModal);
    document.getElementById('refreshUsersAdminBtn').addEventListener('click', loadAdminUsers);

    // Set up log filters
    document.getElementById('applyLogFiltersBtn').addEventListener('click', applyLogFilters);
    document.getElementById('clearLogFiltersBtn').addEventListener('click', clearLogFilters);

    // Load initial data
    loadAdminUsers();
    loadSystemStats();
}

// Switch between admin tabs
function switchAdminTab(tabName) {
    // Update tab buttons
    document.querySelectorAll('.admin-nav-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.getElementById(`${tabName}Tab`).classList.add('active');

    // Update content
    document.querySelectorAll('.admin-content').forEach(content => {
        content.classList.remove('active');
    });
    document.getElementById(`${tabName}Content`).classList.add('active');

    // Load tab-specific data
    switch (tabName) {
        case 'userManagement':
            loadAdminUsers();
            break;
        case 'systemLogs':
            loadSystemLogs();
            break;
        case 'systemStats':
            loadSystemStats();
            break;
    }
}

// Load admin users data
async function loadAdminUsers() {
    try {
        Utils.showLoading(document.getElementById('adminUsersTableBody'), 'Loading users...');

        const response = await API.Users.getUsers();
        adminUsersData = response.users;

        renderAdminUsersTable(adminUsersData);

    } catch (error) {
        console.error('Failed to load admin users:', error);
        Utils.showToast('Failed to load users data', 'error');

        document.getElementById('adminUsersTableBody').innerHTML = `
            <tr>
                <td colspan="7" style="text-align: center; color: var(--error-color);">
                    Failed to load users data. Please try again.
                </td>
            </tr>
        `;
    }
}

// Render admin users table
function renderAdminUsersTable(users) {
    const tbody = document.getElementById('adminUsersTableBody');

    tbody.innerHTML = users.map(user => `
        <tr>
            <td><strong>${user.callsign}</strong></td>
            <td>${user.name}</td>
            <td>${Utils.createRankBadge(user.rank)}</td>
            <td>${user.division}</td>
            <td>${Utils.createStatusBadge(user.status, 'user')}</td>
            <td>${user.lastLogin ? Utils.formatDateTime(user.lastLogin) : 'Never'}</td>
            <td>
                <div class="action-buttons">
                    <button class="btn btn-secondary btn-sm" onclick="viewUserDetails('${user.callsign}')">
                        👁 View
                    </button>
                    <button class="btn btn-primary btn-sm" onclick="editUser('${user.callsign}')">
                        ✏️ Edit
                    </button>
                    <button class="btn btn-warning btn-sm" onclick="resetUserPassword('${user.callsign}')">
                        🔑 Reset PW
                    </button>
                    ${user.callsign !== Utils.getStorage('user').callsign ? `
                        <button class="btn btn-danger btn-sm" onclick="deleteUser('${user.callsign}')">
                            🗑️ Delete
                        </button>
                    ` : ''}
                </div>
            </td>
        </tr>
    `).join('');
}

// Load system logs
async function loadSystemLogs() {
    try {
        Utils.showLoading(document.getElementById('logsTableBody'), 'Loading logs...');

        // Load log filters
        await loadLogFilterOptions();

        // Load logs
        const response = await API.Logs.getLogs();
        adminLogsData = response.logs;

        renderLogsTable(adminLogsData);

    } catch (error) {
        console.error('Failed to load system logs:', error);
        Utils.showToast('Failed to load system logs', 'error');

        document.getElementById('logsTableBody').innerHTML = `
            <tr>
                <td colspan="4" style="text-align: center; color: var(--error-color);">
                    Failed to load logs data. Please try again.
                </td>
            </tr>
        `;
    }
}

// Load log filter options
async function loadLogFilterOptions() {
    try {
        const [actorsResponse, actionsResponse] = await Promise.all([
            API.Logs.getLogActors(),
            API.Logs.getLogActions()
        ]);

        // Populate actor filter
        const actorFilter = document.getElementById('logActorFilter');
        actorFilter.innerHTML = '<option value="">All Actors</option>';
        actorsResponse.actors.forEach(actor => {
            actorFilter.innerHTML += `<option value="${actor}">${actor}</option>`;
        });

        // Populate action filter
        const actionFilter = document.getElementById('logActionFilter');
        actionFilter.innerHTML = '<option value="">All Actions</option>';
        actionsResponse.actions.forEach(action => {
            actionFilter.innerHTML += `<option value="${action}">${action}</option>`;
        });

    } catch (error) {
        console.error('Failed to load log filter options:', error);
    }
}

// Apply log filters
function applyLogFilters() {
    const actor = document.getElementById('logActorFilter').value;
    const action = document.getElementById('logActionFilter').value;
    const dateFrom = document.getElementById('logDateFrom').value;
    const dateTo = document.getElementById('logDateTo').value;

    let filteredLogs = adminLogsData;

    if (actor) {
        filteredLogs = filteredLogs.filter(log => log.actor === actor);
    }

    if (action) {
        filteredLogs = filteredLogs.filter(log => log.action === action);
    }

    if (dateFrom) {
        const fromDate = new Date(dateFrom);
        filteredLogs = filteredLogs.filter(log => new Date(log.timestamp) >= fromDate);
    }

    if (dateTo) {
        const toDate = new Date(dateTo);
        toDate.setHours(23, 59, 59, 999); // End of day
        filteredLogs = filteredLogs.filter(log => new Date(log.timestamp) <= toDate);
    }

    renderLogsTable(filteredLogs);
}

// Clear log filters
function clearLogFilters() {
    document.getElementById('logActorFilter').value = '';
    document.getElementById('logActionFilter').value = '';
    document.getElementById('logDateFrom').value = '';
    document.getElementById('logDateTo').value = '';

    renderLogsTable(adminLogsData);
}

// Render logs table
function renderLogsTable(logs) {
    const tbody = document.getElementById('logsTableBody');

    tbody.innerHTML = logs.map(log => `
        <tr>
            <td>${Utils.formatDateTime(log.timestamp)}</td>
            <td>${log.actorName || log.actor} (${log.actorRank || 'System'})</td>
            <td><span class="action-badge">${log.action}</span></td>
            <td>
                <div class="log-details">
                    ${formatLogDetails(log)}
                </div>
            </td>
        </tr>
    `).join('');
}

// Format log details for display
function formatLogDetails(log) {
    if (!log.details) return 'No details';

    const details = log.details;
    let formatted = '';

    switch (log.action) {
        case 'user_created':
            formatted = `Created user ${details.target || 'unknown'}`;
            break;
        case 'user_updated':
            formatted = `Updated user ${details.target || 'unknown'}`;
            if (details.fields) {
                formatted += ` (${details.fields.join(', ')})`;
            }
            break;
        case 'user_deleted':
            formatted = `Deleted user ${details.target || 'unknown'}`;
            break;
        case 'password_changed':
        case 'password_reset':
            formatted = `Password ${log.action.split('_')[1]} for ${details.target || 'unknown'}`;
            break;
        case 'weapon_created':
            formatted = `Created weapon ${details.assetId || 'unknown'} (${details.type || ''})`;
            break;
        case 'weapon_issued':
            formatted = `Issued weapon ${details.assetId || 'unknown'} to ${details.to || 'unknown'}`;
            break;
        case 'weapon_returned':
            formatted = `Returned weapon ${details.assetId || 'unknown'} from ${details.from || 'unknown'}`;
            break;
        case 'vehicle_created':
            formatted = `Created vehicle ${details.assetId || 'unknown'} (${details.model || ''})`;
            break;
        case 'vehicle_assigned':
            formatted = `Assigned vehicle ${details.assetId || 'unknown'} to ${details.to || 'unknown'}`;
            break;
        case 'vehicle_unassigned':
            formatted = `Unassigned vehicle ${details.assetId || 'unknown'} from ${details.from || 'unknown'}`;
            break;
        default:
            formatted = JSON.stringify(details);
    }

    return formatted;
}

// Load system statistics
async function loadSystemStats() {
    try {
        const [usersResponse, weaponsResponse, vehiclesResponse, logsResponse, statsResponse] = await Promise.all([
            API.Users.getUsers(),
            API.Weapons.getWeapons(),
            API.Vehicles.getVehicles(),
            API.Logs.getLogs({ limit: 100 }),
            API.Logs.getLogStats()
        ]);

        // Update stats cards
        document.getElementById('totalUsersStat').textContent = usersResponse.count;
        document.getElementById('totalWeaponsStat').textContent = weaponsResponse.count;
        document.getElementById('totalVehiclesStat').textContent = vehiclesResponse.count;
        document.getElementById('totalLogsStat').textContent = statsResponse.stats.totalLogs;

        // Render users by rank chart
        renderUsersByRankChart(usersResponse.users);

        // Render activity summary
        renderActivitySummary(statsResponse.stats);

    } catch (error) {
        console.error('Failed to load system stats:', error);
        Utils.showToast('Failed to load system statistics', 'error');
    }
}

// Render users by rank chart
function renderUsersByRankChart(users) {
    const rankCounts = {};
    users.forEach(user => {
        rankCounts[user.rank] = (rankCounts[user.rank] || 0) + 1;
    });

    const chartContainer = document.getElementById('usersByRankChart');
    chartContainer.innerHTML = '';

    if (Object.keys(rankCounts).length === 0) {
        chartContainer.innerHTML = '<p>No users found</p>';
        return;
    }

    // Simple bar chart
    const maxCount = Math.max(...Object.values(rankCounts));
    const chartHtml = Object.entries(rankCounts)
        .sort(([,a], [,b]) => b - a)
        .map(([rank, count]) => {
            const percentage = (count / maxCount) * 100;
            return `
                <div class="chart-bar">
                    <div class="chart-label">${rank}</div>
                    <div class="chart-bar-container">
                        <div class="chart-bar-fill" style="width: ${percentage}%"></div>
                        <div class="chart-bar-value">${count}</div>
                    </div>
                </div>
            `;
        }).join('');

    chartContainer.innerHTML = chartHtml;
}

// Render activity summary
function renderActivitySummary(stats) {
    const summaryContainer = document.getElementById('activitySummary');

    if (!stats.actionCounts) {
        summaryContainer.innerHTML = '<p>No activity data available</p>';
        return;
    }

    const topActions = Object.entries(stats.actionCounts)
        .sort(([,a], [,b]) => b - a)
        .slice(0, 10);

    const summaryHtml = `
        <div class="activity-stats">
            <h4>Top Actions (Last 100 entries)</h4>
            <ul class="activity-list">
                ${topActions.map(([action, count]) => `
                    <li><strong>${action}:</strong> ${count} times</li>
                `).join('')}
            </ul>
        </div>
    `;

    summaryContainer.innerHTML = summaryHtml;
}

// Export functions
window.Admin = {
    initAdminPage,
    switchAdminTab,
    loadAdminUsers,
    loadSystemLogs,
    loadSystemStats,
    applyLogFilters,
    clearLogFilters
};

// Initialize when DOM is loaded (for standalone page)
if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', initAdminPage);
}
