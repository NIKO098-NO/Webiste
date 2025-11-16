const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { hashPassword, generateTemporaryPassword } = require('../utils/passwordUtils');
const { logUserAction, ACTION_TYPES } = require('../utils/logger');
const { requireLogin, requirePermission, getCurrentUser } = require('../middleware/auth');
const { validateUserInput } = require('../middleware/validation');
const { PERMISSIONS, getDefaultPermissions, canModifyUser, isValidRank, isValidDivision, isValidStatus } = require('../config/permissions');
const { createUserLimiter } = require('../middleware/rateLimiter');

/**
 * GET /api/users
 * Get all users (roster)
 */
router.get('/', requireLogin, async (req, res) => {
  try {
    const { division, rank, status, search } = req.query;
    
    let users = await db.read('users');

    // Filter by division
    if (division) {
      users = users.filter(user => user.division === division);
    }

    // Filter by rank
    if (rank) {
      users = users.filter(user => user.rank === rank);
    }

    // Filter by status
    if (status) {
      users = users.filter(user => user.status === status);
    }

    // Search by name or callsign
    if (search) {
      const searchLower = search.toLowerCase();
      users = users.filter(user => 
        user.name.toLowerCase().includes(searchLower) ||
        user.callsign.toLowerCase().includes(searchLower)
      );
    }

    // Remove passwords from response
    const usersWithoutPasswords = users.map(({ password, ...user }) => user);

    res.json({
      success: true,
      count: usersWithoutPasswords.length,
      users: usersWithoutPasswords
    });

  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({
      error: 'Failed to retrieve users',
      message: 'An error occurred while retrieving users'
    });
  }
});

/**
 * GET /api/users/:callsign
 * Get specific user by callsign
 */
router.get('/:callsign', requireLogin, async (req, res) => {
  try {
    const { callsign } = req.params;
    
    const user = await db.findOne('users', 'callsign', callsign.toUpperCase());

    if (!user) {
      return res.status(404).json({
        error: 'User not found',
        message: 'User with specified callsign not found'
      });
    }

    // Remove password from response
    const { password, ...userWithoutPassword } = user;

    res.json({
      success: true,
      user: userWithoutPassword
    });

  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      error: 'Failed to retrieve user',
      message: 'An error occurred while retrieving user'
    });
  }
});

/**
 * POST /api/users
 * Create new user (requires manage_users permission)
 */
router.post('/', requirePermission(PERMISSIONS.MANAGE_USERS), validateUserInput, createUserLimiter, async (req, res) => {
  try {
    const { callsign, name, rank, division, badge, password } = req.body;
    const actor = getCurrentUser(req);

    // Validate required fields
    if (!callsign || !name || !rank || !division || !badge) {
      return res.status(400).json({
        error: 'Missing required fields',
        message: 'Callsign, name, rank, division, and badge are required'
      });
    }

    // Validate rank
    if (!isValidRank(rank)) {
      return res.status(400).json({
        error: 'Invalid rank',
        message: 'Invalid rank specified'
      });
    }

    // Validate division
    if (!isValidDivision(division)) {
      return res.status(400).json({
        error: 'Invalid division',
        message: 'Invalid division specified'
      });
    }

    // Check if callsign already exists
    const existingUser = await db.findOne('users', 'callsign', callsign.toUpperCase());
    if (existingUser) {
      return res.status(409).json({
        error: 'Callsign already exists',
        message: 'A user with this callsign already exists'
      });
    }

    // Generate temporary password if not provided
    const tempPassword = password || generateTemporaryPassword();
    const hashedPassword = await hashPassword(tempPassword);

    // Get default permissions for rank
    const defaultPermissions = getDefaultPermissions(rank);

    // Create user object
    const newUser = {
      callsign: callsign.toUpperCase(),
      password: hashedPassword,
      name,
      rank,
      division,
      badge,
      status: 'Active',
      joined: new Date().toISOString().split('T')[0],
      permissions: defaultPermissions
    };

    // Save user
    await db.insert('users', newUser);

    // Log action
    await logUserAction(ACTION_TYPES.USER_CREATED, actor, callsign, {
      rank,
      division
    });

    // Return user without password
    const { password: _, ...userWithoutPassword } = newUser;

    res.status(201).json({
      success: true,
      message: 'User created successfully',
      user: userWithoutPassword,
      temporaryPassword: password ? undefined : tempPassword
    });

  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({
      error: 'Failed to create user',
      message: 'An error occurred while creating user'
    });
  }
});

/**
 * PUT /api/users/:callsign
 * Update user (requires manage_users permission)
 */
router.put('/:callsign', requirePermission(PERMISSIONS.MANAGE_USERS), validateUserInput, async (req, res) => {
  try {
    const { callsign } = req.params;
    const updates = req.body;
    const actor = getCurrentUser(req);

    // Find target user
    const targetUser = await db.findOne('users', 'callsign', callsign.toUpperCase());

    if (!targetUser) {
      return res.status(404).json({
        error: 'User not found',
        message: 'User with specified callsign not found'
      });
    }

    // Check if actor can modify target user
    if (!canModifyUser(actor, targetUser)) {
      return res.status(403).json({
        error: 'Insufficient permissions',
        message: 'You cannot modify users of equal or higher rank'
      });
    }

    // Validate rank if being updated
    if (updates.rank && !isValidRank(updates.rank)) {
      return res.status(400).json({
        error: 'Invalid rank',
        message: 'Invalid rank specified'
      });
    }

    // Validate division if being updated
    if (updates.division && !isValidDivision(updates.division)) {
      return res.status(400).json({
        error: 'Invalid division',
        message: 'Invalid division specified'
      });
    }

    // Validate status if being updated
    if (updates.status && !isValidStatus(updates.status)) {
      return res.status(400).json({
        error: 'Invalid status',
        message: 'Invalid status specified'
      });
    }

    // Don't allow updating password through this endpoint
    delete updates.password;
    delete updates.callsign; // Callsign cannot be changed

    // Update user
    const updatedUser = await db.update('users', 'callsign', callsign.toUpperCase(), updates);

    // Log action
    const changedFields = Object.keys(updates);
    await logUserAction(ACTION_TYPES.USER_UPDATED, actor, callsign, {
      fields: changedFields
    });

    // Return user without password
    const { password, ...userWithoutPassword } = updatedUser;

    res.json({
      success: true,
      message: 'User updated successfully',
      user: userWithoutPassword
    });

  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({
      error: 'Failed to update user',
      message: 'An error occurred while updating user'
    });
  }
});

/**
 * DELETE /api/users/:callsign
 * Delete user (requires manage_users permission)
 */
router.delete('/:callsign', requirePermission(PERMISSIONS.MANAGE_USERS), async (req, res) => {
  try {
    const { callsign } = req.params;
    const actor = getCurrentUser(req);

    // Find target user
    const targetUser = await db.findOne('users', 'callsign', callsign.toUpperCase());

    if (!targetUser) {
      return res.status(404).json({
        error: 'User not found',
        message: 'User with specified callsign not found'
      });
    }

    // Check if actor can modify target user
    if (!canModifyUser(actor, targetUser)) {
      return res.status(403).json({
        error: 'Insufficient permissions',
        message: 'You cannot delete users of equal or higher rank'
      });
    }

    // Prevent deleting yourself
    if (callsign.toUpperCase() === actor.callsign) {
      return res.status(400).json({
        error: 'Cannot delete self',
        message: 'You cannot delete your own account'
      });
    }

    // Delete user
    await db.delete('users', 'callsign', callsign.toUpperCase());

    // Log action
    await logUserAction(ACTION_TYPES.USER_DELETED, actor, callsign, {
      rank: targetUser.rank,
      division: targetUser.division
    });

    res.json({
      success: true,
      message: 'User deleted successfully'
    });

  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({
      error: 'Failed to delete user',
      message: 'An error occurred while deleting user'
    });
  }
});

/**
 * POST /api/users/:callsign/reset-password
 * Reset user password (requires manage_users permission)
 */
router.post('/:callsign/reset-password', requirePermission(PERMISSIONS.MANAGE_USERS), async (req, res) => {
  try {
    const { callsign } = req.params;
    const actor = getCurrentUser(req);

    // Find target user
    const targetUser = await db.findOne('users', 'callsign', callsign.toUpperCase());

    if (!targetUser) {
      return res.status(404).json({
        error: 'User not found',
        message: 'User with specified callsign not found'
      });
    }

    // Check if actor can modify target user
    if (!canModifyUser(actor, targetUser)) {
      return res.status(403).json({
        error: 'Insufficient permissions',
        message: 'You cannot reset passwords for users of equal or higher rank'
      });
    }

    // Generate new temporary password
    const tempPassword = generateTemporaryPassword();
    const hashedPassword = await hashPassword(tempPassword);

    // Update user password
    await db.update('users', 'callsign', callsign.toUpperCase(), {
      password: hashedPassword
    });

    // Log action
    await logUserAction(ACTION_TYPES.PASSWORD_RESET, actor, callsign);

    res.json({
      success: true,
      message: 'Password reset successfully',
      temporaryPassword: tempPassword
    });

  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({
      error: 'Failed to reset password',
      message: 'An error occurred while resetting password'
    });
  }
});

module.exports = router;
