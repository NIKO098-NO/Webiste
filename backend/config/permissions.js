/**
 * Permission definitions and role-based access control
 */

// Available permissions
const PERMISSIONS = {
  MANAGE_USERS: 'manage_users',
  MANAGE_ASSETS: 'manage_assets',
  VIEW_LOGS: 'view_logs',
  DEPLOY_CHANGES: 'deploy_changes',
  ASSIGN_ASSETS: 'assign_assets',
  UPDATE_STATUS: 'update_status',
  VIEW_ROSTER: 'view_roster',
  REQUEST_ASSETS: 'request_assets'
};

// Rank hierarchy (higher number = higher authority)
const RANK_HIERARCHY = {
  'Director': 100,
  'Commander': 80,
  'Lieutenant': 70,
  'Sergeant': 50,
  'Corporal': 30,
  'Officer': 20,
  'Cadet': 10
};

// Default permissions by rank
const RANK_PERMISSIONS = {
  'Director': [
    PERMISSIONS.MANAGE_USERS,
    PERMISSIONS.MANAGE_ASSETS,
    PERMISSIONS.VIEW_LOGS,
    PERMISSIONS.DEPLOY_CHANGES,
    PERMISSIONS.ASSIGN_ASSETS,
    PERMISSIONS.UPDATE_STATUS,
    PERMISSIONS.VIEW_ROSTER,
    PERMISSIONS.REQUEST_ASSETS
  ],
  'Commander': [
    PERMISSIONS.ASSIGN_ASSETS,
    PERMISSIONS.UPDATE_STATUS,
    PERMISSIONS.VIEW_ROSTER,
    PERMISSIONS.REQUEST_ASSETS,
    PERMISSIONS.MANAGE_ASSETS
  ],
  'Lieutenant': [
    PERMISSIONS.ASSIGN_ASSETS,
    PERMISSIONS.UPDATE_STATUS,
    PERMISSIONS.VIEW_ROSTER,
    PERMISSIONS.REQUEST_ASSETS,
    PERMISSIONS.MANAGE_ASSETS
  ],
  'Sergeant': [
    PERMISSIONS.UPDATE_STATUS,
    PERMISSIONS.VIEW_ROSTER,
    PERMISSIONS.REQUEST_ASSETS
  ],
  'Corporal': [
    PERMISSIONS.VIEW_ROSTER,
    PERMISSIONS.REQUEST_ASSETS
  ],
  'Officer': [
    PERMISSIONS.VIEW_ROSTER,
    PERMISSIONS.REQUEST_ASSETS
  ],
  'Cadet': [
    PERMISSIONS.VIEW_ROSTER
  ]
};

// Divisions
const DIVISIONS = [
  'GSP',      // Georgia State Patrol
  'SCSO',     // Stapleton County Sheriff's Office
  'DOT',      // Department of Transportation
  'FIRE',     // Fire Department
  'EMS',      // Emergency Medical Services
  'DOC',      // Department of Corrections
  'CIVILIAN'  // Civilian
];

// User statuses
const USER_STATUS = {
  ACTIVE: 'Active',
  LOA: 'LOA',
  SUSPENDED: 'Suspended',
  TERMINATED: 'Terminated'
};

// Asset statuses
const ASSET_STATUS = {
  AVAILABLE: 'Available',
  ISSUED: 'Issued',
  MAINTENANCE: 'Maintenance',
  OUT_OF_SERVICE: 'Out of Service',
  LOST: 'Lost'
};

/**
 * Check if user has a specific permission
 */
function hasPermission(user, permission) {
  if (!user || !user.permissions) {
    return false;
  }

  // Directors have all permissions
  if (user.rank === 'Director') {
    return true;
  }

  return user.permissions.includes(permission);
}

/**
 * Check if user has any of the specified permissions
 */
function hasAnyPermission(user, permissions) {
  return permissions.some(permission => hasPermission(user, permission));
}

/**
 * Check if user has all of the specified permissions
 */
function hasAllPermissions(user, permissions) {
  return permissions.every(permission => hasPermission(user, permission));
}

/**
 * Get default permissions for a rank
 */
function getDefaultPermissions(rank) {
  return RANK_PERMISSIONS[rank] || [];
}

/**
 * Check if rank1 is higher than rank2
 */
function isHigherRank(rank1, rank2) {
  const level1 = RANK_HIERARCHY[rank1] || 0;
  const level2 = RANK_HIERARCHY[rank2] || 0;
  return level1 > level2;
}

/**
 * Check if user can modify target user
 * Users can only modify users of lower rank
 */
function canModifyUser(actor, target) {
  // Directors can modify anyone
  if (actor.rank === 'Director') {
    return true;
  }

  // Can't modify users of equal or higher rank
  return isHigherRank(actor.rank, target.rank);
}

/**
 * Validate rank
 */
function isValidRank(rank) {
  return Object.keys(RANK_HIERARCHY).includes(rank);
}

/**
 * Validate division
 */
function isValidDivision(division) {
  return DIVISIONS.includes(division);
}

/**
 * Validate status
 */
function isValidStatus(status) {
  return Object.values(USER_STATUS).includes(status);
}

module.exports = {
  PERMISSIONS,
  RANK_HIERARCHY,
  RANK_PERMISSIONS,
  DIVISIONS,
  USER_STATUS,
  ASSET_STATUS,
  hasPermission,
  hasAnyPermission,
  hasAllPermissions,
  getDefaultPermissions,
  isHigherRank,
  canModifyUser,
  isValidRank,
  isValidDivision,
  isValidStatus
};
