const { hasPermission } = require('../config/permissions');

/**
 * Middleware to require user to be logged in
 */
function requireLogin(req, res, next) {
  if (!req.session || !req.session.user) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'You must be logged in to access this resource'
    });
  }
  next();
}

/**
 * Middleware to require specific permission
 */
function requirePermission(permission) {
  return (req, res, next) => {
    if (!req.session || !req.session.user) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'You must be logged in to access this resource'
      });
    }

    const user = req.session.user;

    if (!hasPermission(user, permission)) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You do not have permission to perform this action',
        requiredPermission: permission
      });
    }

    next();
  };
}

/**
 * Middleware to require any of the specified permissions
 */
function requireAnyPermission(permissions) {
  return (req, res, next) => {
    if (!req.session || !req.session.user) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'You must be logged in to access this resource'
      });
    }

    const user = req.session.user;
    const hasAny = permissions.some(permission => hasPermission(user, permission));

    if (!hasAny) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You do not have permission to perform this action',
        requiredPermissions: permissions
      });
    }

    next();
  };
}

/**
 * Middleware to require Director rank
 */
function requireDirector(req, res, next) {
  if (!req.session || !req.session.user) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'You must be logged in to access this resource'
    });
  }

  if (req.session.user.rank !== 'Director') {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'This action requires Director rank'
    });
  }

  next();
}

/**
 * Optional authentication - adds user to request if logged in, but doesn't require it
 */
function optionalAuth(req, res, next) {
  // User info is already in session if logged in
  next();
}

/**
 * Get current user from session
 */
function getCurrentUser(req) {
  return req.session && req.session.user ? req.session.user : null;
}

module.exports = {
  requireLogin,
  requirePermission,
  requireAnyPermission,
  requireDirector,
  optionalAuth,
  getCurrentUser
};
