/**
 * Input validation and sanitization middleware
 */

/**
 * Sanitize string input - remove potentially dangerous characters
 */
function sanitizeString(str) {
  if (typeof str !== 'string') return str;
  
  // Remove HTML tags and script content
  return str
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<[^>]+>/g, '')
    .trim();
}

/**
 * Validate callsign format (e.g., X-00A, GSP-123)
 */
function validateCallsign(callsign) {
  if (!callsign || typeof callsign !== 'string') {
    return { valid: false, message: 'Callsign is required' };
  }

  const sanitized = sanitizeString(callsign);
  
  // Callsign format: Letters/Numbers, dash, Letters/Numbers
  const callsignRegex = /^[A-Z0-9]+-[A-Z0-9]+$/i;
  
  if (!callsignRegex.test(sanitized)) {
    return {
      valid: false,
      message: 'Callsign must be in format: XXX-XXX (e.g., X-00A, GSP-123)'
    };
  }

  if (sanitized.length > 20) {
    return { valid: false, message: 'Callsign must be 20 characters or less' };
  }

  return { valid: true, value: sanitized.toUpperCase() };
}

/**
 * Validate name
 */
function validateName(name) {
  if (!name || typeof name !== 'string') {
    return { valid: false, message: 'Name is required' };
  }

  const sanitized = sanitizeString(name);

  if (sanitized.length < 2) {
    return { valid: false, message: 'Name must be at least 2 characters' };
  }

  if (sanitized.length > 50) {
    return { valid: false, message: 'Name must be 50 characters or less' };
  }

  return { valid: true, value: sanitized };
}

/**
 * Validate badge number
 */
function validateBadge(badge) {
  if (!badge || typeof badge !== 'string') {
    return { valid: false, message: 'Badge number is required' };
  }

  const sanitized = sanitizeString(badge);

  if (sanitized.length > 20) {
    return { valid: false, message: 'Badge number must be 20 characters or less' };
  }

  return { valid: true, value: sanitized };
}

/**
 * Validate weapon/vehicle ID
 */
function validateAssetId(id, type = 'asset') {
  if (!id || typeof id !== 'string') {
    return { valid: false, message: `${type} ID is required` };
  }

  const sanitized = sanitizeString(id);

  if (sanitized.length > 30) {
    return { valid: false, message: `${type} ID must be 30 characters or less` };
  }

  return { valid: true, value: sanitized };
}

/**
 * Validate notes/description field
 */
function validateNotes(notes) {
  if (!notes) {
    return { valid: true, value: '' };
  }

  if (typeof notes !== 'string') {
    return { valid: false, message: 'Notes must be a string' };
  }

  const sanitized = sanitizeString(notes);

  if (sanitized.length > 500) {
    return { valid: false, message: 'Notes must be 500 characters or less' };
  }

  return { valid: true, value: sanitized };
}

/**
 * Validate date format (ISO 8601)
 */
function validateDate(date) {
  if (!date) {
    return { valid: true, value: new Date().toISOString().split('T')[0] };
  }

  const dateObj = new Date(date);
  
  if (isNaN(dateObj.getTime())) {
    return { valid: false, message: 'Invalid date format' };
  }

  return { valid: true, value: dateObj.toISOString().split('T')[0] };
}

/**
 * Validate array of strings
 */
function validateStringArray(arr, fieldName = 'field') {
  if (!arr) {
    return { valid: true, value: [] };
  }

  if (!Array.isArray(arr)) {
    return { valid: false, message: `${fieldName} must be an array` };
  }

  const sanitized = arr
    .filter(item => typeof item === 'string')
    .map(item => sanitizeString(item));

  return { valid: true, value: sanitized };
}

/**
 * Middleware to validate user creation/update
 */
function validateUserInput(req, res, next) {
  const errors = [];
  const { callsign, name, rank, division, badge, status, permissions } = req.body;

  // Validate callsign (required for new users)
  if (req.method === 'POST' && callsign) {
    const callsignValidation = validateCallsign(callsign);
    if (!callsignValidation.valid) {
      errors.push(callsignValidation.message);
    } else {
      req.body.callsign = callsignValidation.value;
    }
  }

  // Validate name
  if (name) {
    const nameValidation = validateName(name);
    if (!nameValidation.valid) {
      errors.push(nameValidation.message);
    } else {
      req.body.name = nameValidation.value;
    }
  }

  // Validate badge
  if (badge) {
    const badgeValidation = validateBadge(badge);
    if (!badgeValidation.valid) {
      errors.push(badgeValidation.message);
    } else {
      req.body.badge = badgeValidation.value;
    }
  }

  // Validate permissions array
  if (permissions) {
    const permValidation = validateStringArray(permissions, 'permissions');
    if (!permValidation.valid) {
      errors.push(permValidation.message);
    } else {
      req.body.permissions = permValidation.value;
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed',
      messages: errors
    });
  }

  next();
}

/**
 * Middleware to validate asset input
 */
function validateAssetInput(req, res, next) {
  const errors = [];
  const { notes, assigned_to } = req.body;

  // Validate notes
  if (notes) {
    const notesValidation = validateNotes(notes);
    if (!notesValidation.valid) {
      errors.push(notesValidation.message);
    } else {
      req.body.notes = notesValidation.value;
    }
  }

  // Validate assigned_to (callsign)
  if (assigned_to) {
    const callsignValidation = validateCallsign(assigned_to);
    if (!callsignValidation.valid) {
      errors.push(`Assigned to: ${callsignValidation.message}`);
    } else {
      req.body.assigned_to = callsignValidation.value;
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed',
      messages: errors
    });
  }

  next();
}

module.exports = {
  sanitizeString,
  validateCallsign,
  validateName,
  validateBadge,
  validateAssetId,
  validateNotes,
  validateDate,
  validateStringArray,
  validateUserInput,
  validateAssetInput
};
