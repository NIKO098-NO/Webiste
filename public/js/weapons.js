/**
 * Weapons page functionality
 */

let weaponsData = [];
let currentWeaponFilters = {};

// Initialize weapons page
function initWeaponsPage() {
    // Set up event listeners
    document.getElementById('weaponDivisionFilter').addEventListener('change', applyWeaponFilters);
    document.getElementById('weaponStatusFilter').addEventListener('change', applyWeaponFilters);
    document.getElementById('weaponAssignedFilter').addEventListener('input', Utils.debounce(applyWeaponFilters, 300));
    document.getElementById('weaponSearchInput').addEventListener('input', Utils.debounce(applyWeaponFilters, 300));
    document.getElementById('refreshWeaponsBtn').addEventListener('click', loadWeapons);
    document.getElementById('clearWeaponFiltersBtn').addEventListener('click', clearWeaponFilters);
    document.getElementById('addWeaponBtn').addEventListener('click', showAddWeaponModal);

    // Check permissions for add weapon button
    if (!Utils.hasPermission('manage_assets')) {
        document.getElementById('addWeaponBtn').style.display = 'none';
    }

    // Load initial data
    loadWeapons();
}

// Load weapons data
async function loadWeapons() {
    try {
        Utils.showLoading(document.getElementById('weaponsTableBody'), 'Loading weapons...');

        const response = await API.Weapons.getWeapons();
        weaponsData = response.weapons;

        renderWeapons(weaponsData);

    } catch (error) {
        console.error('Failed to load weapons:', error);
        Utils.showToast('Failed to load weapons data', 'error');

        document.getElementById('weaponsTableBody').innerHTML = `
            <tr>
                <td colspan="7" style="text-align: center; color: var(--error-color);">
                    Failed to load weapons data. Please try again.
                </td>
            </tr>
        `;
    }
}

// Apply filters to weapons data
function applyWeaponFilters() {
    const division = document.getElementById('weaponDivisionFilter').value;
    const status = document.getElementById('weaponStatusFilter').value;
    const assigned_to = document.getElementById('weaponAssignedFilter').value.toUpperCase();
    const search = document.getElementById('weaponSearchInput').value.toLowerCase();

    currentWeaponFilters = { division, status, assigned_to, search };

    let filteredData = weaponsData;

    // Apply filters
    if (division) {
        filteredData = filteredData.filter(weapon => weapon.division === division);
    }

    if (status) {
        filteredData = filteredData.filter(weapon => weapon.status === status);
    }

    if (assigned_to) {
        filteredData = filteredData.filter(weapon => weapon.assigned_to === assigned_to);
    }

    if (search) {
        filteredData = filteredData.filter(weapon =>
            weapon.type.toLowerCase().includes(search) ||
            weapon.serial.toLowerCase().includes(search) ||
            weapon.id.toLowerCase().includes(search)
        );
    }

    renderWeapons(filteredData);
}

// Clear all filters
function clearWeaponFilters() {
    document.getElementById('weaponDivisionFilter').value = '';
    document.getElementById('weaponStatusFilter').value = '';
    document.getElementById('weaponAssignedFilter').value = '';
    document.getElementById('weaponSearchInput').value = '';

    currentWeaponFilters = {};
    renderWeapons(weaponsData);
}

// Render weapons table
function renderWeapons(weapons) {
    const tbody = document.getElementById('weaponsTableBody');
    const emptyState = document.getElementById('weaponsEmptyState');

    if (weapons.length === 0) {
        tbody.innerHTML = '';
        Utils.show(emptyState);
        return;
    }

    Utils.hide(emptyState);

    tbody.innerHTML = weapons.map(weapon => `
        <tr>
            <td><strong>${weapon.id}</strong></td>
            <td>${weapon.type}</td>
            <td>${weapon.serial}</td>
            <td>${weapon.division}</td>
            <td>${Utils.createStatusBadge(weapon.status, 'asset')}</td>
            <td>${weapon.assigned_to || 'Unassigned'}</td>
            <td>
                <div class="action-buttons">
                    ${createWeaponActionButtons(weapon)}
                </div>
            </td>
        </tr>
    `).join('');
}

// Create action buttons for weapon row
function createWeaponActionButtons(weapon) {
    const buttons = [];

    // View details button (everyone can view)
    buttons.push(
        `<button class="btn btn-secondary btn-sm" onclick="viewWeaponDetails('${weapon.id}')">
            👁 View
        </button>`
    );

    // Edit button (only if user has manage_assets permission)
    if (Utils.hasPermission('manage_assets')) {
        buttons.push(
            `<button class="btn btn-primary btn-sm" onclick="editWeapon('${weapon.id}')">
                ✏️ Edit
            </button>`
        );
    }

    // Issue/Return buttons based on status
    if (Utils.hasPermission('assign_assets')) {
        if (weapon.status === 'Available') {
            buttons.push(
                `<button class="btn btn-success btn-sm" onclick="issueWeapon('${weapon.id}')">
                    📤 Issue
                </button>`
            );
        } else if (weapon.status === 'Issued') {
            buttons.push(
                `<button class="btn btn-warning btn-sm" onclick="returnWeapon('${weapon.id}')">
                    📥 Return
                </button>`
            );
        }
    }

    return buttons.join('');
}

// Show add weapon modal
function showAddWeaponModal() {
    if (!Utils.hasPermission('manage_assets')) {
        Utils.showToast('You do not have permission to add weapons', 'error');
        return;
    }

    const modalContent = `
        <form id="addWeaponForm">
            <div class="form-row">
                <div class="form-group">
                    <label for="weaponId">Weapon ID *</label>
                    <input type="text" id="weaponId" name="id" required placeholder="e.g., W-0001">
                </div>
                <div class="form-group">
                    <label for="weaponType">Type *</label>
                    <input type="text" id="weaponType" name="type" required placeholder="e.g., Glock 17">
                </div>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label for="weaponSerial">Serial Number *</label>
                    <input type="text" id="weaponSerial" name="serial" required placeholder="Serial number">
                </div>
                <div class="form-group">
                    <label for="weaponDivision">Division *</label>
                    <select id="weaponDivision" name="division" required>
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
            <div class="form-group">
                <label for="weaponNotes">Notes</label>
                <textarea id="weaponNotes" name="notes" rows="3" placeholder="Additional notes..."></textarea>
            </div>
        </form>
    `;

    const modalFooter = `
        <button type="button" class="btn btn-secondary" onclick="Utils.$$('.modal')[0].remove()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="submitAddWeaponForm()">Add Weapon</button>
    `;

    const modal = Utils.createModal('Add New Weapon', modalContent, modalFooter);
    Utils.showModal(modal);
}

// Submit add weapon form
async function submitAddWeaponForm() {
    const form = document.getElementById('addWeaponForm');
    const formData = Utils.serializeForm(form);

    // Validate required fields
    const errors = [];
    if (!formData.id) errors.push('Weapon ID is required');
    if (!formData.type) errors.push('Type is required');
    if (!formData.serial) errors.push('Serial number is required');
    if (!formData.division) errors.push('Division is required');

    if (errors.length > 0) {
        Utils.showToast('Please fill in all required fields', 'error');
        return;
    }

    try {
        await API.Weapons.createWeapon(formData);

        Utils.showToast('Weapon added successfully!', 'success');

        // Close modal
        Utils.$$('.modal')[0].remove();

        // Reload weapons
        loadWeapons();

    } catch (error) {
        Utils.showToast(`Failed to add weapon: ${error.message}`, 'error');
    }
}

// View weapon details
async function viewWeaponDetails(weaponId) {
    try {
        const response = await API.Weapons.getWeapon(weaponId);
        const weapon = response.weapon;

        const modalContent = `
            <div class="weapon-details">
                <div class="form-row">
                    <div class="form-group">
                        <label>Weapon ID</label>
                        <div><strong>${weapon.id}</strong></div>
                    </div>
                    <div class="form-group">
                        <label>Type</label>
                        <div>${weapon.type}</div>
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label>Serial Number</label>
                        <div>${weapon.serial}</div>
                    </div>
                    <div class="form-group">
                        <label>Division</label>
                        <div>${weapon.division}</div>
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label>Status</label>
                        <div>${Utils.createStatusBadge(weapon.status, 'asset')}</div>
                    </div>
                    <div class="form-group">
                        <label>Assigned To</label>
                        <div>${weapon.assigned_to || 'Unassigned'}</div>
                    </div>
                </div>
                <div class="form-group">
                    <label>Notes</label>
                    <div>${weapon.notes || 'No notes'}</div>
                </div>
                ${weapon.history && weapon.history.length > 0 ? `
                    <div class="form-group">
                        <label>History</label>
                        <div class="history-list">
                            ${weapon.history.map(entry => `
                                <div class="history-item">
                                    <strong>${entry.action}</strong> by ${entry.by} on ${Utils.formatDateTime(entry.date)}
                                    ${entry.notes ? `<br><small>${entry.notes}</small>` : ''}
                                </div>
                            `).join('')}
                        </div>
                    </div>
                ` : ''}
            </div>
        `;

        const modal = Utils.createModal(`Weapon Details - ${weapon.id}`, modalContent);
        Utils.showModal(modal);

    } catch (error) {
        Utils.showToast(`Failed to load weapon details: ${error.message}`, 'error');
    }
}

// Edit weapon
async function editWeapon(weaponId) {
    if (!Utils.hasPermission('manage_assets')) {
        Utils.showToast('You do not have permission to edit weapons', 'error');
        return;
    }

    try {
        const response = await API.Weapons.getWeapon(weaponId);
        const weapon = response.weapon;

        const modalContent = `
            <form id="editWeaponForm">
                <div class="form-row">
                    <div class="form-group">
                        <label for="editWeaponType">Type *</label>
                        <input type="text" id="editWeaponType" name="type" value="${weapon.type}" required>
                    </div>
                    <div class="form-group">
                        <label for="editWeaponSerial">Serial Number *</label>
                        <input type="text" id="editWeaponSerial" name="serial" value="${weapon.serial}" required>
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label for="editWeaponDivision">Division *</label>
                        <select id="editWeaponDivision" name="division" required>
                            <option value="GSP" ${weapon.division === 'GSP' ? 'selected' : ''}>GSP</option>
                            <option value="SCSO" ${weapon.division === 'SCSO' ? 'selected' : ''}>SCSO</option>
                            <option value="DOT" ${weapon.division === 'DOT' ? 'selected' : ''}>DOT</option>
                            <option value="FIRE" ${weapon.division === 'FIRE' ? 'selected' : ''}>FIRE</option>
                            <option value="EMS" ${weapon.division === 'EMS' ? 'selected' : ''}>EMS</option>
                            <option value="DOC" ${weapon.division === 'DOC' ? 'selected' : ''}>DOC</option>
                            <option value="CIVILIAN" ${weapon.division === 'CIVILIAN' ? 'selected' : ''}>CIVILIAN</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label for="editWeaponAssigned">Assigned To</label>
                        <input type="text" id="editWeaponAssigned" name="assigned_to"
                               value="${weapon.assigned_to || ''}" placeholder="Callsign or leave blank">
                    </div>
                </div>
                <div class="form-group">
                    <label for="editWeaponNotes">Notes</label>
                    <textarea id="editWeaponNotes" name="notes" rows="3">${weapon.notes || ''}</textarea>
                </div>
            </form>
        `;

        const modalFooter = `
            <button type="button" class="btn btn-danger" onclick="deleteWeapon('${weaponId}')">Delete Weapon</button>
            <button type="button" class="btn btn-secondary" onclick="Utils.$$('.modal')[0].remove()">Cancel</button>
            <button type="button" class="btn btn-primary" onclick="submitEditWeaponForm('${weaponId}')">Update Weapon</button>
        `;

        const modal = Utils.createModal(`Edit Weapon - ${weaponId}`, modalContent, modalFooter);
        Utils.showModal(modal);

    } catch (error) {
        Utils.showToast(`Failed to load weapon details: ${error.message}`, 'error');
    }
}

// Submit edit weapon form
async function submitEditWeaponForm(weaponId) {
    const form = document.getElementById('editWeaponForm');
    const formData = Utils.serializeForm(form);

    // Handle assigned_to
    if (formData.assigned_to) {
        formData.assigned_to = formData.assigned_to.toUpperCase();
    } else {
        formData.assigned_to = null;
    }

    try {
        await API.Weapons.updateWeapon(weaponId, formData);

        Utils.showToast('Weapon updated successfully!', 'success');

        // Close modal
        Utils.$$('.modal')[0].remove();

        // Reload weapons
        loadWeapons();

    } catch (error) {
        Utils.showToast(`Failed to update weapon: ${error.message}`, 'error');
    }
}

// Delete weapon
async function deleteWeapon(weaponId) {
    if (!Utils.hasPermission('manage_assets')) {
        Utils.showToast('You do not have permission to delete weapons', 'error');
        return;
    }

    if (!confirm(`Are you sure you want to delete weapon ${weaponId}? This action cannot be undone.`)) {
        return;
    }

    try {
        await API.Weapons.deleteWeapon(weaponId);

        Utils.showToast('Weapon deleted successfully!', 'success');

        // Close modal
        Utils.$$('.modal')[0].remove();

        // Reload weapons
        loadWeapons();

    } catch (error) {
        Utils.showToast(`Failed to delete weapon: ${error.message}`, 'error');
    }
}

// Issue weapon
async function issueWeapon(weaponId) {
    if (!Utils.hasPermission('assign_assets')) {
        Utils.showToast('You do not have permission to issue weapons', 'error');
        return;
    }

    const modalContent = `
        <form id="issueWeaponForm">
            <div class="form-group">
                <label for="issueCallsign">Officer Callsign *</label>
                <input type="text" id="issueCallsign" name="callsign" required
                       placeholder="e.g., X-00A" style="text-transform: uppercase;">
            </div>
            <div class="form-group">
                <label for="issueNotes">Notes</label>
                <textarea id="issueNotes" name="notes" rows="3" placeholder="Issue notes..."></textarea>
            </div>
        </form>
    `;

    const modalFooter = `
        <button type="button" class="btn btn-secondary" onclick="Utils.$$('.modal')[0].remove()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="submitIssueWeaponForm('${weaponId}')">Issue Weapon</button>
    `;

    const modal = Utils.createModal(`Issue Weapon - ${weaponId}`, modalContent, modalFooter);
    Utils.showModal(modal);
}

// Submit issue weapon form
async function submitIssueWeaponForm(weaponId) {
    const form = document.getElementById('issueWeaponForm');
    const formData = Utils.serializeForm(form);

    if (!formData.callsign) {
        Utils.showToast('Officer callsign is required', 'error');
        return;
    }

    try {
        await API.Weapons.issueWeapon(weaponId, formData.callsign.toUpperCase(), formData.notes);

        Utils.showToast('Weapon issued successfully!', 'success');

        // Close modal
        Utils.$$('.modal')[0].remove();

        // Reload weapons
        loadWeapons();

    } catch (error) {
        Utils.showToast(`Failed to issue weapon: ${error.message}`, 'error');
    }
}

// Return weapon
async function returnWeapon(weaponId) {
    if (!Utils.hasPermission('assign_assets')) {
        Utils.showToast('You do not have permission to return weapons', 'error');
        return;
    }

    const modalContent = `
        <form id="returnWeaponForm">
            <div class="form-group">
                <label for="returnNotes">Return Notes</label>
                <textarea id="returnNotes" name="notes" rows="3" placeholder="Return notes..."></textarea>
            </div>
        </form>
    `;

    const modalFooter = `
        <button type="button" class="btn btn-secondary" onclick="Utils.$$('.modal')[0].remove()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="submitReturnWeaponForm('${weaponId}')">Return Weapon</button>
    `;

    const modal = Utils.createModal(`Return Weapon - ${weaponId}`, modalContent, modalFooter);
    Utils.showModal(modal);
}

// Submit return weapon form
async function submitReturnWeaponForm(weaponId) {
    const form = document.getElementById('returnWeaponForm');
    const formData = Utils.serializeForm(form);

    try {
        await API.Weapons.returnWeapon(weaponId, formData.notes);

        Utils.showToast('Weapon returned successfully!', 'success');

        // Close modal
        Utils.$$('.modal')[0].remove();

        // Reload weapons
        loadWeapons();

    } catch (error) {
        Utils.showToast(`Failed to return weapon: ${error.message}`, 'error');
    }
}

// Export functions
window.Weapons = {
    initWeaponsPage,
    loadWeapons,
    applyWeaponFilters,
    clearWeaponFilters,
    showAddWeaponModal,
    submitAddWeaponForm,
    viewWeaponDetails,
    editWeapon,
    submitEditWeaponForm,
    deleteWeapon,
    issueWeapon,
    submitIssueWeaponForm,
    returnWeapon,
    submitReturnWeaponForm
};

// Initialize when DOM is loaded (for standalone page)
if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', initWeaponsPage);
}
