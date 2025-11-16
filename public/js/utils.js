/**
 * Utility functions for the ERLC Database frontend
 */

// DOM utilities
function $(selector) {
    return document.querySelector(selector);
}

function $$(selector) {
    return document.querySelectorAll(selector);
}

// Show/hide elements
function show(element) {
    element.classList.remove('hidden');
}

function hide(element) {
    element.classList.add('hidden');
}

// Toast notifications
function showToast(message, type = 'info', duration = 5000) {
    const toast = document.createElement('div');
    toast.className = `alert alert-${type}`;
    toast.innerHTML = `
        <span class="alert-icon">${getToastIcon(type)}</span>
        <div class="alert-content">${message}</div>
        <button class="alert-close" onclick="this.parentElement.remove()">&times;</button>
    `;

    // Add to page
    const container = $('#modalContainer') || document.body;
    container.appendChild(toast);

    // Auto remove
    if (duration > 0) {
        setTimeout(() => {
            if (toast.parentElement) {
                toast.remove();
            }
        }, duration);
    }

    return toast;
}

function getToastIcon(type) {
    const icons = {
        success: '✓',
        error: '✕',
        warning: '⚠',
        info: 'ℹ'
    };
    return icons[type] || icons.info;
}

// Loading states
function showLoading(element, text = 'Loading...') {
    element.innerHTML = `
        <div class="loading-text">
            <div class="loading-spinner"></div>
            ${text}
        </div>
    `;
}

function hideLoading(element) {
    // This will be replaced by actual content
}

// Format dates
function formatDate(dateString) {
    if (!dateString) return 'N/A';

    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

function formatDateTime(dateString) {
    if (!dateString) return 'N/A';

    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Format status badges
function createStatusBadge(status, type = 'user') {
    const statusClasses = {
        user: {
            'Active': 'status-active',
            'LOA': 'status-inactive',
            'Suspended': 'status-suspended',
            'Terminated': 'status-suspended'
        },
        asset: {
            'Available': 'status-available',
            'Issued': 'status-issued',
            'Maintenance': 'status-maintenance',
            'Out of Service': 'status-suspended',
            'Lost': 'status-suspended'
        }
    };

    const classes = statusClasses[type] || statusClasses.user;
    const className = classes[status] || 'status-inactive';

    return `<span class="status-badge ${className}">${status}</span>`;
}

// Format rank badges
function createRankBadge(rank) {
    const rankClasses = {
        'Director': 'rank-director',
        'Commander': 'rank-commander',
        'Lieutenant': 'rank-lieutenant',
        'Sergeant': 'rank-sergeant',
        'Corporal': 'rank-corporal',
        'Officer': 'rank-officer',
        'Cadet': 'rank-cadet'
    };

    const className = rankClasses[rank] || 'rank-cadet';
    return `<span class="rank-badge ${className}">${rank}</span>`;
}

// Create action buttons
function createActionButton(text, icon, onClick, className = 'btn-secondary', size = 'sm') {
    const button = document.createElement('button');
    button.className = `btn ${className} ${size}`;
    button.innerHTML = icon ? `<span class="btn-icon">${icon}</span> ${text}` : text;
    button.onclick = onClick;
    return button;
}

// Modal utilities
function createModal(title, content, footer = null) {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <div class="modal-header">
                <h3 class="modal-title">${title}</h3>
                <button class="modal-close" onclick="this.closest('.modal').remove()">&times;</button>
            </div>
            <div class="modal-body">
                ${content}
            </div>
            ${footer ? `<div class="modal-footer">${footer}</div>` : ''}
        </div>
    `;

    // Close on background click
    modal.onclick = (e) => {
        if (e.target === modal) {
            modal.remove();
        }
    };

    return modal;
}

function showModal(modal) {
    const container = $('#modalContainer') || document.body;
    container.appendChild(modal);
}

// Form utilities
function serializeForm(form) {
    const data = {};
    const formData = new FormData(form);

    for (let [key, value] of formData.entries()) {
        // Handle checkboxes
        if (form.elements[key].type === 'checkbox') {
            data[key] = form.elements[key].checked;
        } else {
            data[key] = value;
        }
    }

    return data;
}

function populateForm(form, data) {
    Object.keys(data).forEach(key => {
        const element = form.elements[key];
        if (element) {
            if (element.type === 'checkbox') {
                element.checked = data[key];
            } else {
                element.value = data[key];
            }
        }
    });
}

// Validation utilities
function validateRequired(value, fieldName) {
    if (!value || value.trim() === '') {
        return `${fieldName} is required`;
    }
    return null;
}

function validateCallsign(callsign) {
    if (!callsign) return 'Callsign is required';

    const regex = /^[A-Z0-9]+-[A-Z0-9]+$/i;
    if (!regex.test(callsign)) {
        return 'Callsign must be in format: XXX-XXX (e.g., X-00A)';
    }

    return null;
}

// Local storage utilities
function setStorage(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
        console.warn('Failed to save to localStorage:', e);
    }
}

function getStorage(key) {
    try {
        const item = localStorage.getItem(key);
        return item ? JSON.parse(item) : null;
    } catch (e) {
        console.warn('Failed to read from localStorage:', e);
        return null;
    }
}

function removeStorage(key) {
    try {
        localStorage.removeItem(key);
    } catch (e) {
        console.warn('Failed to remove from localStorage:', e);
    }
}

// URL utilities
function getQueryParam(param) {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get(param);
}

function setQueryParam(param, value) {
    const url = new URL(window.location);
    if (value) {
        url.searchParams.set(param, value);
    } else {
        url.searchParams.delete(param);
    }
    window.history.replaceState({}, '', url);
}

// Debounce function
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Check if user has permission
function hasPermission(permission) {
    const user = getStorage('user');
    return user && user.permissions && user.permissions.includes(permission);
}

// Navigation
function navigateToPage(page) {
    // Update URL hash
    window.location.hash = page;

    // Update navigation
    $$('.nav-link').forEach(link => {
        link.classList.remove('active');
    });

    const activeLink = $(`.nav-link[data-page="${page}"]`);
    if (activeLink) {
        activeLink.classList.add('active');
    }

    // Hide all pages
    $$('.page').forEach(pageEl => {
        pageEl.classList.remove('active');
    });

    // Show target page
    const targetPage = $(`#${page}Page`);
    if (targetPage) {
        targetPage.classList.add('active');
    }

    // Load page content
    loadPageContent(page);
}

// Export utilities globally
window.Utils = {
    $,
    $$,
    show,
    hide,
    showToast,
    showLoading,
    hideLoading,
    formatDate,
    formatDateTime,
    createStatusBadge,
    createRankBadge,
    createActionButton,
    createModal,
    showModal,
    serializeForm,
    populateForm,
    validateRequired,
    validateCallsign,
    setStorage,
    getStorage,
    removeStorage,
    getQueryParam,
    setQueryParam,
    debounce,
    hasPermission,
    navigateToPage
};
