/**
 * Roster page functionality
 */

let rosterData = [];
let currentFilters = {};

// Initialize roster page
function initRosterPage() {
    // Set up event listeners
    document.getElementById('divisionFilter').addEventListener('change', applyFilters);
    document.getElementById('rankFilter').addEventListener('change', applyFilters);
    document.getElementById('statusFilter').addEventListener('change', applyFilters);
    document.getElementById('searchInput').addEventListener('input', Utils.debounce(applyFilters, 300));
    document.getElementById('refreshBtn').addEventListener('click', loadRoster);
    document.getElementById('clearFiltersBtn').addEventListener('click', clearFilters);
    document.getElementById('addUserBtn').addEventListener('click', showAddUserModal);

    // Check permissions for add user button
    if (!Utils.hasPermission('manage_users')) {
        document.getElementById('addUserBtn').style.display = 'none';
    }

    // Load initial data
    loadRoster();
}

// Load roster data
async function loadRoster() {
    try {
        Utils.showLoading(document.getElementById('rosterTableBody'), 'Loading roster...');

        const response = await API.Users.getUsers();
        rosterData = response.users;

        renderRoster(rosterData);

    } catch (error) {
        console.error('Failed to load roster:', error);
        Utils.showToast('Failed to load roster data', 'error');

        document.getElementById('rosterTableBody').innerHTML = `
            <tr>
                <td colspan="7" style="text-align: center; color: var(--error-color);">
                    Failed to load roster data. Please try again.
                </td>
            </tr>
        `;
    }
}

// Apply filters to roster data
function applyFilters() {
    const division = document.getElementById('divisionFilter').value;
    const rank = document.getElementById('rankFilter').value;
    const status = document.getElementById('statusFilter').value;
    const search = document.getElementById('searchInput').value.toLowerCase();

    currentFilters = { division, rank, status, search };

    let filteredData = rosterData;

    // Apply filters
    if (division) {
        filteredData = filteredData.filter(user => user.division === division);
    }

    if (rank) {
        filteredData = filteredData.filter(user => user.rank === rank);
    }

    if (status) {
        filteredData = filteredData.filter(user => user.status === status);
    }

    if (search) {
        filteredData = filteredData.filter(user =>
            user.name.toLowerCase().includes(search) ||
            user.callsign.toLowerCase().includes(search)
        );
    }

    renderRoster(filteredData);
}

// Clear all filters
function clearFilters() {
    document.getElementById('divisionFilter').value = '';
    document.getElementById('rankFilter').value = '';
    document.getElementById('statusFilter').value = '';
    document.getElementById('searchInput').value = '';

    currentFilters = {};
    renderRoster(rosterData);
}

// Render roster table
function renderRoster(users) {
    const tbody = document.getElementById('rosterTableBody');
    const emptyState = document.getElementById('emptyState');

    if (users.length === 0) {
        tbody.innerHTML = '';
        Utils.show(emptyState);
        return;
    }

    Utils.hide(emptyState);

    tbody.innerHTML = users.map(user => `
        <tr>
            <td><strong>${user.callsign}</strong></td>
            <td>${user.name}</td>
            <td>${Utils.createRankBadge(user.rank)}</td>
            <td>${user.division}</td>
            <td>${Utils.createStatusBadge(user.status, 'user')}</td>
            <td>${Utils.formatDate(user.joined)}</td>
            <td>
                <div class="action-buttons">
                    ${createUserActionButtons(user)}
                </div>
            </td>
        </tr>
    `).join('');
}

// Create action buttons for user row
function createUserActionButtons(user) {
    const buttons = [];

    // View details button (everyone can view)
    buttons.push(
        `<button class="btn btn-secondary btn-sm" onclick="viewUserDetails('${user.callsign}')">
            👁 View
        </button>`
    );

    // Edit button (only if user has manage_users permission)
    if (Utils.hasPermission('manage_users')) {
        buttons.push(
            `<button class="btn btn-primary btn-sm" onclick="editUser('${user.callsign}')">
                ✏️ Edit
            </button>`
        );
    }

    // Reset password button (only for Directors)
    if (Utils.hasPermission('manage_users')) {
        buttons.push(
            `<button class="btn btn-warning btn-sm" onclick="resetUserPassword('${user.callsign}')">
                🔑 Reset
            </button>`
        );
    }

    return buttons.join('');
}

// Show add user modal
function showAddUserModal() {
    if (!Utils.hasPermission('manage_users')) {
        Utils.showToast('You do not have permission to add users', 'error');
        return;
    }

    const modalContent = `
        <form id="addUserForm">
            <div class="form-row">
                <div class="form-group">
                    <label for="userCallsign">Callsign *</label>
                    <input type="text" id="userCallsign" name="callsign" required
                           placeholder="e.g., X-00A" style="text-transform: uppercase;">
                </div>
                <div class="form-group">
                    <label for="userName">Name *</label>
                    <input type="text" id="userName" name="name" required placeholder="Full name">
                </div>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label for="userRank">Rank *</label>
                    <select id="userRank" name="rank" required>
                        <option value="">Select Rank</option>
                        <option value="Director">Director</option>
                        <option value="Commander">Commander</option>
                        <option value="Lieutenant">Lieutenant</option>
                        <option value="Sergeant">Sergeant</option>
                        <option value="Corporal">Corporal</option>
                        <option value="Officer">Officer</option>
                        <option value="Cadet">Cadet</option>
                    </select>
                </div>
                <div class="form-group">
                    <label for="userDivision">Division *</label>
                    <select id="userDivision" name="division" required>
                        <option value="">Select Division</option>
                        <option value="GSP">GSP</option>
                        <option value="SCSO">SCSO</option>
                        <option value="DOT">DOT</option>
                        <option value="FIRE">FIRE</option>
                        <option value="EMS">EMS</option>
                        <option value="DOC">DOC</option>
                        <option value="CIVILIAN">CIVILIAN</option>
                    </select>
                </div>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label for="userBadge">Badge Number *</label>
                    <input type="text" id="userBadge" name="badge" required placeholder="Badge number">
                </div>
                <div class="form-group">
                    <label for="userPassword">Temporary Password</label>
                    <input type="password" id="userPassword" name="password"
                           placeholder="Leave blank for auto-generated">
                </div>
            </div>
        </form>
    `;

    const modalFooter = `
        <button type="button" class="btn btn-secondary" onclick="Utils.$$('.modal')[0].remove()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="submitAddUserForm()">Add Member</button>
    `;

    const modal = Utils.createModal('Add New Member', modalContent, modalFooter);
    Utils.showModal(modal);
}

// Submit add user form
async function submitAddUserForm() {
    const form = document.getElementById('addUserForm');
    const formData = Utils.serializeForm(form);

    // Validate required fields
    const errors = [];
    if (!formData.callsign) errors.push('Callsign is required');
    if (!formData.name) errors.push('Name is required');
    if (!formData.rank) errors.push('Rank is required');
    if (!formData.division) errors.push('Division is required');
    if (!formData.badge) errors.push('Badge number is required');

    if (errors.length > 0) {
        Utils.showToast('Please fill in all required fields', 'error');
        return;
    }

    try {
        const response = await API.Users.createUser(formData);

        Utils.showToast('Member added successfully!', 'success');

        // Close modal
        Utils.$$('.modal')[0].remove();

        // Reload roster
        loadRoster();

        // Show temporary password if auto-generated
        if (response.temporaryPassword) {
            setTimeout(() => {
                Utils.showToast(`Temporary password: ${response.temporaryPassword}`, 'info', 10000);
            }, 1000);
        }

    } catch (error) {
        Utils.showToast(`Failed to add member: ${error.message}`, 'error');
    }
}

// View user details
async function viewUserDetails(callsign) {
    try {
        const response = await API.Users.getUser(callsign);
        const user = response.user;

        const modalContent = `
            <div class="user-details">
                <div class="form-row">
                    <div class="form-group">
                        <label>Callsign</label>
                        <div><strong>${user.callsign}</strong></div>
                    </div>
                    <div class="form-group">
                        <label>Name</label>
                        <div>${user.name}</div>
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label>Rank</label>
                        <div>${Utils.createRankBadge(user.rank)}</div>
                    </div>
                    <div class="form-group">
                        <label>Division</label>
                        <div>${user.division}</div>
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label>Badge Number</label>
                        <div>${user.badge}</div>
                    </div>
                    <div class="form-group">
                        <label>Status</label>
                        <div>${Utils.createStatusBadge(user.status, 'user')}</div>
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label>Joined</label>
                        <div>${Utils.formatDate(user.joined)}</div>
                    </div>
                    <div class="form-group">
                        <label>Permissions</label>
                        <div>${user.permissions ? user.permissions.join(', ') : 'None'}</div>
                    </div>
                </div>
            </div>
        `;

        const modal = Utils.createModal(`Member Details - ${user.callsign}`, modalContent);
        Utils.showModal(modal);

    } catch (error) {
        Utils.showToast(`Failed to load user details: ${error.message}`, 'error');
    }
}

// Edit user
async function editUser(callsign) {
    if (!Utils.hasPermission('manage_users')) {
        Utils.showToast('You do not have permission to edit users', 'error');
        return;
    }

    try {
        const response = await API.Users.getUser(callsign);
        const user = response.user;

        const modalContent = `
            <form id="editUserForm">
                <div class="form-row">
                    <div class="form-group">
                        <label for="editUserName">Name *</label>
                        <input type="text" id="editUserName" name="name" value="${user.name}" required>
                    </div>
                    <div class="form-group">
                        <label for="editUserRank">Rank *</label>
                        <select id="editUserRank" name="rank" required>
                            <option value="Director" ${user.rank === 'Director' ? 'selected' : ''}>Director</option>
                            <option value="Commander" ${user.rank === 'Commander' ? 'selected' : ''}>Commander</option>
                            <option value="Lieutenant" ${user.rank === 'Lieutenant' ? 'selected' : ''}>Lieutenant</option>
                            <option value="Sergeant" ${user.rank === 'Sergeant' ? 'selected' : ''}>Sergeant</option>
                            <option value="Corporal" ${user.rank === 'Corporal' ? 'selected' : ''}>Corporal</option>
                            <option value="Officer" ${user.rank === 'Officer' ? 'selected' : ''}>Officer</option>
                            <option value="Cadet" ${user.rank === 'Cadet' ? 'selected' : ''}>Cadet</option>
                        </select>
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label for="editUserDivision">Division *</label>
                        <select id="editUserDivision" name="division" required>
                            <option value="GSP" ${user.division === 'GSP' ? 'selected' : ''}>GSP</option>
                            <option value="SCSO" ${user.division === 'SCSO' ? 'selected' : ''}>SCSO</option>
                            <option value="DOT" ${user.division === 'DOT' ? 'selected' : ''}>DOT</option>
                            <option value="FIRE" ${user.division === 'FIRE' ? 'selected' : ''}>FIRE</option>
                            <option value="EMS" ${user.division === 'EMS' ? 'selected' : ''}>EMS</option>
                            <option value="DOC" ${user.division === 'DOC' ? 'selected' : ''}>DOC</option>
                            <option value="CIVILIAN" ${user.division === 'CIVILIAN' ? 'selected' : ''}>CIVILIAN</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label for="editUserBadge">Badge Number *</label>
                        <input type="text" id="editUserBadge" name="badge" value="${user.badge}" required>
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label for="editUserStatus">Status *</label>
                        <select id="editUserStatus" name="status" required>
                            <option value="Active" ${user.status === 'Active' ? 'selected' : ''}>Active</option>
                            <option value="LOA" ${user.status === 'LOA' ? 'selected' : ''}>LOA</option>
                            <option value="Suspended" ${user.status === 'Suspended' ? 'selected' : ''}>Suspended</option>
                            <option value="Terminated" ${user.status === 'Terminated' ? 'selected' : ''}>Terminated</option>
                        </select>
                    </div>
                </div>
            </form>
        `;

        const modalFooter = `
            <button type="button" class="btn btn-secondary" onclick="Utils.$$('.modal')[0].remove()">Cancel</button>
            <button type="button" class="btn btn-primary" onclick="submitEditUserForm('${callsign}')">Update Member</button>
        `;

        const modal = Utils.createModal(`Edit Member - ${callsign}`, modalContent, modalFooter);
        Utils.showModal(modal);

    } catch (error) {
        Utils.showToast(`Failed to load user details: ${error.message}`, 'error');
    }
}

// Submit edit user form
async function submitEditUserForm(callsign) {
    const form = document.getElementById('editUserForm');
    const formData = Utils.serializeForm(form);

    try {
        await API.Users.updateUser(callsign, formData);

        Utils.showToast('Member updated successfully!', 'success');

        // Close modal
        Utils.$$('.modal')[0].remove();

        // Reload roster
        loadRoster();

    } catch (error) {
        Utils.showToast(`Failed to update member: ${error.message}`, 'error');
    }
}

// Reset user password
async function resetUserPassword(callsign) {
    if (!Utils.hasPermission('manage_users')) {
        Utils.showToast('You do not have permission to reset passwords', 'error');
        return;
    }

    if (!confirm(`Are you sure you want to reset the password for ${callsign}? A temporary password will be generated.`)) {
        return;
    }

    try {
        const response = await API.Users.resetPassword(callsign);

        Utils.showToast('Password reset successfully!', 'success');

        // Show temporary password
        setTimeout(() => {
            Utils.showToast(`Temporary password for ${callsign}: ${response.temporaryPassword}`, 'info', 15000);
        }, 1000);

    } catch (error) {
        Utils.showToast(`Failed to reset password: ${error.message}`, 'error');
    }
}

// Export functions
window.Roster = {
    initRosterPage,
    loadRoster,
    applyFilters,
    clearFilters,
    showAddUserModal,
    submitAddUserForm,
    viewUserDetails,
    editUser,
    submitEditUserForm,
    resetUserPassword
};

// Initialize when DOM is loaded (for standalone page)
if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', initRosterPage);
}
