const db = require('../config/database');

/**
 * Audit logger for tracking all critical actions
 */

/**
 * Log an action to the audit trail
 */
async function logAction(action, actor, details = {}) {
  try {
    const logEntry = {
      action,
      actor: actor.callsign || actor,
      actorName: actor.name || 'System',
      actorRank: actor.rank || 'System',
      details,
      timestamp: new Date().toISOString()
    };

    await db.appendLog(logEntry);
    
    // Also log to console in development
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[AUDIT] ${logEntry.timestamp} - ${logEntry.actor} (${logEntry.actorRank}) - ${action}`, details);
    }

    return true;
  } catch (error) {
    console.error('Error logging action:', error);
    // Don't throw - logging failure shouldn't break the application
    return false;
  }
}

/**
 * Log user-related actions
 */
async function logUserAction(action, actor, targetCallsign, details = {}) {
  return logAction(action, actor, {
    target: targetCallsign,
    ...details
  });
}

/**
 * Log asset-related actions
 */
async function logAssetAction(action, actor, assetType, assetId, details = {}) {
  return logAction(action, actor, {
    assetType,
    assetId,
    ...details
  });
}

/**
 * Log authentication events
 */
async function logAuthEvent(event, callsign, success, details = {}) {
  return logAction(`auth_${event}`, { callsign, name: callsign, rank: 'Unknown' }, {
    success,
    ...details
  });
}

/**
 * Get logs with filters
 */
async function getLogs(filters = {}) {
  try {
    return await db.getLogs(filters);
  } catch (error) {
    console.error('Error retrieving logs:', error);
    throw error;
  }
}

/**
 * Action types for reference
 */
const ACTION_TYPES = {
  // User actions
  USER_CREATED: 'user_created',
  USER_UPDATED: 'user_updated',
  USER_DELETED: 'user_deleted',
  USER_STATUS_CHANGED: 'user_status_changed',
  USER_RANK_CHANGED: 'user_rank_changed',
  USER_PERMISSIONS_CHANGED: 'user_permissions_changed',
  PASSWORD_CHANGED: 'password_changed',
  PASSWORD_RESET: 'password_reset',
  
  // Auth actions
  AUTH_LOGIN: 'auth_login',
  AUTH_LOGOUT: 'auth_logout',
  AUTH_FAILED: 'auth_failed',
  
  // Asset actions
  WEAPON_CREATED: 'weapon_created',
  WEAPON_UPDATED: 'weapon_updated',
  WEAPON_DELETED: 'weapon_deleted',
  WEAPON_ISSUED: 'weapon_issued',
  WEAPON_RETURNED: 'weapon_returned',
  
  VEHICLE_CREATED: 'vehicle_created',
  VEHICLE_UPDATED: 'vehicle_updated',
  VEHICLE_DELETED: 'vehicle_deleted',
  VEHICLE_ASSIGNED: 'vehicle_assigned',
  VEHICLE_UNASSIGNED: 'vehicle_unassigned',
  
  // System actions
  SYSTEM_BACKUP: 'system_backup',
  SYSTEM_RESTORE: 'system_restore',
  SYSTEM_CONFIG_CHANGED: 'system_config_changed'
};

module.exports = {
  logAction,
  logUserAction,
  logAssetAction,
  logAuthEvent,
  getLogs,
  ACTION_TYPES
};
