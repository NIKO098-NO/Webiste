/**
 * Vehicles page functionality
 */

let vehiclesData = [];
let currentVehicleFilters = {};

// Initialize vehicles page
function initVehiclesPage() {
    // Set up event listeners
    document.getElementById('vehicleDivisionFilter').addEventListener('change', applyVehicleFilters);
    document.getElementById('vehicleConditionFilter').addEventListener('change', applyVehicleFilters);
    document.getElementById('vehicleAssignedFilter').addEventListener('input', Utils.debounce(applyVehicleFilters, 300));
    document.getElementById('vehicleSearchInput').addEventListener('input', Utils.debounce(applyVehicleFilters, 300));
    document.getElementById('refreshVehiclesBtn').addEventListener('click', loadVehicles);
    document.getElementById('clearVehicleFiltersBtn').addEventListener('click', clearVehicleFilters);
    document.getElementById('addVehicleBtn').addEventListener('click', showAddVehicleModal);

    // Check permissions for add vehicle button
    if (!Utils.hasPermission('manage_assets')) {
        document.getElementById('addVehicleBtn').style.display = 'none';
    }

    // Load initial data
    loadVehicles();
}

// Load vehicles data
async function loadVehicles() {
    try {
        Utils.showLoading(document.getElementById('vehiclesTableBody'), 'Loading vehicles...');

        const response = await API.Vehicles.getVehicles();
        vehiclesData = response.vehicles;

        renderVehicles(vehiclesData);

    } catch (error) {
        console.error('Failed to load vehicles:', error);
        Utils.showToast('Failed to load vehicles data', 'error');

        document.getElementById('vehiclesTableBody').innerHTML = `
            <tr>
                <td colspan="7" style="text-align: center; color: var(--error-color);">
                    Failed to load vehicles data. Please try again.
                </td>
            </tr>
        `;
    }
}

// Apply filters to vehicles data
function applyVehicleFilters() {
    const division = document.getElementById('vehicleDivisionFilter').value;
    const condition = document.getElementById('vehicleConditionFilter').value;
    const assigned_to = document.getElementById('vehicleAssignedFilter').value.toUpperCase();
    const search = document.getElementById('vehicleSearchInput').value.toLowerCase();

    currentVehicleFilters = { division, condition, assigned_to, search };

    let filteredData = vehiclesData;

    // Apply filters
    if (division) {
        filteredData = filteredData.filter(vehicle => vehicle.division === division);
    }

    if (condition) {
        filteredData = filteredData.filter(vehicle => vehicle.condition === condition);
    }

    if (assigned_to) {
        filteredData = filteredData.filter(vehicle => vehicle.assigned_to === assigned_to);
    }

    if (search) {
        filteredData = filteredData.filter(vehicle =>
            vehicle.unit.toLowerCase().includes(search) ||
            vehicle.model.toLowerCase().includes(search) ||
            vehicle.plate.toLowerCase().includes(search)
        );
    }

    renderVehicles(filteredData);
}

// Clear all filters
function clearVehicleFilters() {
    document.getElementById('vehicleDivisionFilter').value = '';
    document.getElementById('vehicleConditionFilter').value = '';
    document.getElementById('vehicleAssignedFilter').value = '';
    document.getElementById('vehicleSearchInput').value = '';

    currentVehicleFilters = {};
    renderVehicles(vehiclesData);
}

// Render vehicles table
function renderVehicles(vehicles) {
    const tbody = document.getElementById('vehiclesTableBody');
    const emptyState = document.getElementById('vehiclesEmptyState');

    if (vehicles.length === 0) {
        tbody.innerHTML = '';
        Utils.show(emptyState);
        return;
    }

    Utils.hide(emptyState);

    tbody.innerHTML = vehicles.map(vehicle => `
        <tr>
            <td><strong>${vehicle.unit}</strong></td>
            <td>${vehicle.model}</td>
            <td>${vehicle.plate}</td>
            <td>${vehicle.division}</td>
            <td>${vehicle.condition}</td>
            <td>${vehicle.assigned_to || 'Unassigned'}</td>
            <td>
                <div class="action-buttons">
                    ${createVehicleActionButtons(vehicle)}
                </div>
            </td>
        </tr>
    `).join('');
}

// Create action buttons for vehicle row
function createVehicleActionButtons(vehicle) {
    const buttons = [];

    // View details button (everyone can view)
    buttons.push(
        `<button class="btn btn-secondary btn-sm" onclick="viewVehicleDetails('${vehicle.unit}')">
            👁 View
        </button>`
    );

    // Edit button (only if user has manage_assets permission)
    if (Utils.hasPermission('manage_assets')) {
        buttons.push(
            `<button class="btn btn-primary btn-sm" onclick="editVehicle('${vehicle.unit}')">
                ✏️ Edit
            </button>`
        );
    }

    // Assign/Unassign buttons based on status
    if (Utils.hasPermission('assign_assets')) {
        if (!vehicle.assigned_to) {
            buttons.push(
                `<button class="btn btn-success btn-sm" onclick="assignVehicle('${vehicle.unit}')">
                    📤 Assign
                </button>`
            );
        } else {
            buttons.push(
                `<button class="btn btn-warning btn-sm" onclick="unassignVehicle('${vehicle.unit}')">
                    📥 Unassign
                </button>`
            );
        }
    }

    return buttons.join('');
}

// Show add vehicle modal
function showAddVehicleModal() {
    if (!Utils.hasPermission('manage_assets')) {
        Utils.showToast('You do not have permission to add vehicles', 'error');
        return;
    }

    const modalContent = `
        <form id="addVehicleForm">
            <div class="form-row">
                <div class="form-group">
                    <label for="vehicleUnit">Unit Number *</label>
                    <input type="text" id="vehicleUnit" name="unit" required placeholder="e.g., GSP-12">
                </div>
                <div class="form-group">
                    <label for="vehicleModel">Model *</label>
                    <input type="text" id="vehicleModel" name="model" required placeholder="e.g., Dodge Charger">
                </div>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label for="vehiclePlate">License Plate *</label>
                    <input type="text" id="vehiclePlate" name="plate" required placeholder="License plate">
                </div>
                <div class="form-group">
                    <label for="vehicleDivision">Division *</label>
                    <select id="vehicleDivision" name="division" required>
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
                <label for="vehicleEquipment">Equipment</label>
                <textarea id="vehicleEquipment" name="equipment" rows="3"
                          placeholder="Comma-separated equipment list (e.g., lightbar, radio, radar)"></textarea>
            </div>
        </form>
    `;

    const modalFooter = `
        <button type="button" class="btn btn-secondary" onclick="Utils.$$('.modal')[0].remove()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="submitAddVehicleForm()">Add Vehicle</button>
    `;

    const modal = Utils.createModal('Add New Vehicle', modalContent, modalFooter);
    Utils.showModal(modal);
}

// Submit add vehicle form
async function submitAddVehicleForm() {
    const form = document.getElementById('addVehicleForm');
    const formData = Utils.serializeForm(form);

    // Parse equipment
    if (formData.equipment) {
        formData.equipment = formData.equipment.split(',').map(item => item.trim()).filter(item => item);
    } else {
        formData.equipment = [];
    }

    // Validate required fields
    const errors = [];
    if (!formData.unit) errors.push('Unit number is required');
    if (!formData.model) errors.push('Model is required');
    if (!formData.plate) errors.push('License plate is required');
    if (!formData.division) errors.push('Division is required');

    if (errors.length > 0) {
        Utils.showToast('Please fill in all required fields', 'error');
        return;
    }

    try {
        await API.Vehicles.createVehicle(formData);

        Utils.showToast('Vehicle added successfully!', 'success');

        // Close modal
        Utils.$$('.modal')[0].remove();

        // Reload vehicles
        loadVehicles();

    } catch (error) {
        Utils.showToast(`Failed to add vehicle: ${error.message}`, 'error');
    }
}

// View vehicle details
async function viewVehicleDetails(unit) {
    try {
        const response = await API.Vehicles.getVehicle(unit);
        const vehicle = response.vehicle;

        const modalContent = `
            <div class="vehicle-details">
                <div class="form-row">
                    <div class="form-group">
                        <label>Unit Number</label>
                        <div><strong>${vehicle.unit}</strong></div>
                    </div>
                    <div class="form-group">
                        <label>Model</label>
                        <div>${vehicle.model}</div>
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label>License Plate</label>
                        <div>${vehicle.plate}</div>
                    </div>
                    <div class="form-group">
                        <label>Division</label>
                        <div>${vehicle.division}</div>
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label>Condition</label>
                        <div>${vehicle.condition}</div>
                    </div>
                    <div class="form-group">
                        <label>Assigned To</label>
                        <div>${vehicle.assigned_to || 'Unassigned'}</div>
                    </div>
                </div>
                <div class="form-group">
                    <label>Equipment</label>
                    <div>${vehicle.equipment && vehicle.equipment.length > 0
                        ? vehicle.equipment.join(', ')
                        : 'No equipment listed'}</div>
                </div>
                ${vehicle.history && vehicle.history.length > 0 ? `
                    <div class="form-group">
                        <label>History</label>
                        <div class="history-list">
                            ${vehicle.history.map(entry => `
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

        const modal = Utils.createModal(`Vehicle Details - ${vehicle.unit}`, modalContent);
        Utils.showModal(modal);

    } catch (error) {
        Utils.showToast(`Failed to load vehicle details: ${error.message}`, 'error');
    }
}

// Edit vehicle
async function editVehicle(unit) {
    if (!Utils.hasPermission('manage_assets')) {
        Utils.showToast('You do not have permission to edit vehicles', 'error');
        return;
    }

    try {
        const response = await API.Vehicles.getVehicle(unit);
        const vehicle = response.vehicle;

        const modalContent = `
            <form id="editVehicleForm">
                <div class="form-row">
                    <div class="form-group">
                        <label for="editVehicleModel">Model *</label>
                        <input type="text" id="editVehicleModel" name="model" value="${vehicle.model}" required>
                    </div>
                    <div class="form-group">
                        <label for="editVehiclePlate">License Plate *</label>
                        <input type="text" id="editVehiclePlate" name="plate" value="${vehicle.plate}" required>
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label for="editVehicleDivision">Division *</label>
                        <select id="editVehicleDivision" name="division" required>
                            <option value="GSP" ${vehicle.division === 'GSP' ? 'selected' : ''}>GSP</option>
                            <option value="SCSO" ${vehicle.division === 'SCSO' ? 'selected' : ''}>SCSO</option>
                            <option value="DOT" ${vehicle.division === 'DOT' ? 'selected' : ''}>DOT</option>
                            <option value="FIRE" ${vehicle.division === 'FIRE' ? 'selected' : ''}>FIRE</option>
                            <option value="EMS" ${vehicle.division === 'EMS' ? 'selected' : ''}>EMS</option>
                            <option value="DOC" ${vehicle.division === 'DOC' ? 'selected' : ''}>DOC</option>
                            <option value="CIVILIAN" ${vehicle.division === 'CIVILIAN' ? 'selected' : ''}>CIVILIAN</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label for="editVehicleCondition">Condition *</label>
                        <select id="editVehicleCondition" name="condition" required>
                            <option value="Good" ${vehicle.condition === 'Good' ? 'selected' : ''}>Good</option>
                            <option value="Fair" ${vehicle.condition === 'Fair' ? 'selected' : ''}>Fair</option>
                            <option value="Poor" ${vehicle.condition === 'Poor' ? 'selected' : ''}>Poor</option>
                            <option value="Out of Service" ${vehicle.condition === 'Out of Service' ? 'selected' : ''}>Out of Service</option>
                        </select>
                    </div>
                </div>
                <div class="form-group">
                    <label for="editVehicleEquipment">Equipment</label>
                    <textarea id="editVehicleEquipment" name="equipment" rows="3">${vehicle.equipment ? vehicle.equipment.join(', ') : ''}</textarea>
                </div>
            </form>
        `;

        const modalFooter = `
            <button type="button" class="btn btn-danger" onclick="deleteVehicle('${unit}')">Delete Vehicle</button>
            <button type="button" class="btn btn-secondary" onclick="Utils.$$('.modal')[0].remove()">Cancel</button>
            <button type="button" class="btn btn-primary" onclick="submitEditVehicleForm('${unit}')">Update Vehicle</button>
        `;

        const modal = Utils.createModal(`Edit Vehicle - ${unit}`, modalContent, modalFooter);
        Utils.showModal(modal);

    } catch (error) {
        Utils.showToast(`Failed to load vehicle details: ${error.message}`, 'error');
    }
}

// Submit edit vehicle form
async function submitEditVehicleForm(unit) {
    const form = document.getElementById('editVehicleForm');
    const formData = Utils.serializeForm(form);

    // Parse equipment
    if (formData.equipment) {
        formData.equipment = formData.equipment.split(',').map(item => item.trim()).filter(item => item);
    } else {
        formData.equipment = [];
    }

    try {
        await API.Vehicles.updateVehicle(unit, formData);

        Utils.showToast('Vehicle updated successfully!', 'success');

        // Close modal
        Utils.$$('.modal')[0].remove();

        // Reload vehicles
        loadVehicles();

    } catch (error) {
        Utils.showToast(`Failed to update vehicle: ${error.message}`, 'error');
    }
}

// Delete vehicle
async function deleteVehicle(unit) {
    if (!Utils.hasPermission('manage_assets')) {
        Utils.showToast('You do not have permission to delete vehicles', 'error');
        return;
    }

    if (!confirm(`Are you sure you want to delete vehicle ${unit}? This action cannot be undone.`)) {
        return;
    }

    try {
        await API.Vehicles.deleteVehicle(unit);

        Utils.showToast('Vehicle deleted successfully!', 'success');

        // Close modal
        Utils.$$('.modal')[0].remove();

        // Reload vehicles
        loadVehicles();

    } catch (error) {
        Utils.showToast(`Failed to delete vehicle: ${error.message}`, 'error');
    }
}

// Assign vehicle
async function assignVehicle(unit) {
    if (!Utils.hasPermission('assign_assets')) {
        Utils.showToast('You do not have permission to assign vehicles', 'error');
        return;
    }

    const modalContent = `
        <form id="assignVehicleForm">
            <div class="form-group">
                <label for="assignCallsign">Officer Callsign *</label>
                <input type="text" id="assignCallsign" name="callsign" required
                       placeholder="e.g., X-00A" style="text-transform: uppercase;">
            </div>
            <div class="form-group">
                <label for="assignNotes">Notes</label>
                <textarea id="assignNotes" name="notes" rows="3" placeholder="Assignment notes..."></textarea>
            </div>
        </form>
    `;

    const modalFooter = `
        <button type="button" class="btn btn-secondary" onclick="Utils.$$('.modal')[0].remove()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="submitAssignVehicleForm('${unit}')">Assign Vehicle</button>
    `;

    const modal = Utils.createModal(`Assign Vehicle - ${unit}`, modalContent, modalFooter);
    Utils.showModal(modal);
}

// Submit assign vehicle form
async function submitAssignVehicleForm(unit) {
    const form = document.getElementById('assignVehicleForm');
    const formData = Utils.serializeForm(form);

    if (!formData.callsign) {
        Utils.showToast('Officer callsign is required', 'error');
        return;
    }

    try {
        await API.Vehicles.assignVehicle(unit, formData.callsign.toUpperCase(), formData.notes);

        Utils.showToast('Vehicle assigned successfully!', 'success');

        // Close modal
        Utils.$$('.modal')[0].remove();

        // Reload vehicles
        loadVehicles();

    } catch (error) {
        Utils.showToast(`Failed to assign vehicle: ${error.message}`, 'error');
    }
}

// Unassign vehicle
async function unassignVehicle(unit) {
    if (!Utils.hasPermission('assign_assets')) {
        Utils.showToast('You do not have permission to unassign vehicles', 'error');
        return;
    }

    const modalContent = `
        <form id="unassignVehicleForm">
            <div class="form-group">
                <label for="unassignNotes">Unassignment Notes</label>
                <textarea id="unassignNotes" name="notes" rows="3" placeholder="Unassignment notes..."></textarea>
            </div>
        </form>
    `;

    const modalFooter = `
        <button type="button" class="btn btn-secondary" onclick="Utils.$$('.modal')[0].remove()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="submitUnassignVehicleForm('${unit}')">Unassign Vehicle</button>
    `;

    const modal = Utils.createModal(`Unassign Vehicle - ${unit}`, modalContent, modalFooter);
    Utils.showModal(modal);
}

// Submit unassign vehicle form
async function submitUnassignVehicleForm(unit) {
    const form = document.getElementById('unassignVehicleForm');
    const formData = Utils.serializeForm(form);

    try {
        await API.Vehicles.unassignVehicle(unit, formData.notes);

        Utils.showToast('Vehicle unassigned successfully!', 'success');

        // Close modal
        Utils.$$('.modal')[0].remove();

        // Reload vehicles
        loadVehicles();

    } catch (error) {
        Utils.showToast(`Failed to unassign vehicle: ${error.message}`, 'error');
    }
}

// Export functions
window.Vehicles = {
    initVehiclesPage,
    loadVehicles,
    applyVehicleFilters,
    clearVehicleFilters,
    showAddVehicleModal,
    submitAddVehicleForm,
    viewVehicleDetails,
    editVehicle,
    submitEditVehicleForm,
    deleteVehicle,
    assignVehicle,
    submitAssignVehicleForm,
    unassignVehicle,
    submitUnassignVehicleForm
};

// Initialize when DOM is loaded (for standalone page)
if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', initVehiclesPage);
}
