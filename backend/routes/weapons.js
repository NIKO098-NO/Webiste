const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { logAssetAction, ACTION_TYPES } = require('../utils/logger');
const { requireLogin, requirePermission, getCurrentUser } = require('../middleware/auth');
const { validateAssetInput } = require('../middleware/validation');
const { PERMISSIONS, ASSET_STATUS } = require('../config/permissions');

/**
 * GET /api/weapons
 * Get all weapons
 */
router.get('/', requireLogin, async (req, res) => {
  try {
    const { division, status, assigned_to, search } = req.query;
    
    let weapons = await db.read('weapons');

    // Filter by division
    if (division) {
      weapons = weapons.filter(weapon => weapon.division === division);
    }

    // Filter by status
    if (status) {
      weapons = weapons.filter(weapon => weapon.status === status);
    }

    // Filter by assigned officer
    if (assigned_to) {
      weapons = weapons.filter(weapon => weapon.assigned_to === assigned_to.toUpperCase());
    }

    // Search by type, serial, or ID
    if (search) {
      const searchLower = search.toLowerCase();
      weapons = weapons.filter(weapon => 
        weapon.type.toLowerCase().includes(searchLower) ||
        weapon.serial.toLowerCase().includes(searchLower) ||
        weapon.id.toLowerCase().includes(searchLower)
      );
    }

    res.json({
      success: true,
      count: weapons.length,
      weapons
    });

  } catch (error) {
    console.error('Get weapons error:', error);
    res.status(500).json({
      error: 'Failed to retrieve weapons',
      message: 'An error occurred while retrieving weapons'
    });
  }
});

/**
 * GET /api/weapons/:id
 * Get specific weapon by ID
 */
router.get('/:id', requireLogin, async (req, res) => {
  try {
    const { id } = req.params;
    
    const weapon = await db.findOne('weapons', 'id', id);

    if (!weapon) {
      return res.status(404).json({
        error: 'Weapon not found',
        message: 'Weapon with specified ID not found'
      });
    }

    res.json({
      success: true,
      weapon
    });

  } catch (error) {
    console.error('Get weapon error:', error);
    res.status(500).json({
      error: 'Failed to retrieve weapon',
      message: 'An error occurred while retrieving weapon'
    });
  }
});

/**
 * POST /api/weapons
 * Create new weapon (requires manage_assets permission)
 */
router.post('/', requirePermission(PERMISSIONS.MANAGE_ASSETS), validateAssetInput, async (req, res) => {
  try {
    const { id, type, serial, division, notes } = req.body;
    const actor = getCurrentUser(req);

    // Validate required fields
    if (!id || !type || !serial || !division) {
      return res.status(400).json({
        error: 'Missing required fields',
        message: 'ID, type, serial, and division are required'
      });
    }

    // Check if weapon ID already exists
    const existingWeapon = await db.findOne('weapons', 'id', id);
    if (existingWeapon) {
      return res.status(409).json({
        error: 'Weapon ID already exists',
        message: 'A weapon with this ID already exists'
      });
    }

    // Create weapon object
    const newWeapon = {
      id,
      type,
      serial,
      assigned_to: null,
      division,
      status: ASSET_STATUS.AVAILABLE,
      notes: notes || '',
      history: [
        {
          action: 'created',
          by: actor.callsign,
          date: new Date().toISOString(),
          notes: 'Weapon added to inventory'
        }
      ]
    };

    // Save weapon
    await db.insert('weapons', newWeapon);

    // Log action
    await logAssetAction(ACTION_TYPES.WEAPON_CREATED, actor, 'weapon', id, {
      type,
      division
    });

    res.status(201).json({
      success: true,
      message: 'Weapon created successfully',
      weapon: newWeapon
    });

  } catch (error) {
    console.error('Create weapon error:', error);
    res.status(500).json({
      error: 'Failed to create weapon',
      message: 'An error occurred while creating weapon'
    });
  }
});

/**
 * PUT /api/weapons/:id
 * Update weapon (requires manage_assets permission)
 */
router.put('/:id', requirePermission(PERMISSIONS.MANAGE_ASSETS), validateAssetInput, async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    const actor = getCurrentUser(req);

    // Find weapon
    const weapon = await db.findOne('weapons', 'id', id);

    if (!weapon) {
      return res.status(404).json({
        error: 'Weapon not found',
        message: 'Weapon with specified ID not found'
      });
    }

    // Don't allow changing ID
    delete updates.id;

    // If assigning/unassigning, verify user exists
    if (updates.assigned_to) {
      const user = await db.findOne('users', 'callsign', updates.assigned_to.toUpperCase());
      if (!user) {
        return res.status(404).json({
          error: 'User not found',
          message: 'Cannot assign weapon to non-existent user'
        });
      }
      updates.assigned_to = updates.assigned_to.toUpperCase();
      updates.status = ASSET_STATUS.ISSUED;
    } else if (updates.assigned_to === null) {
      updates.status = ASSET_STATUS.AVAILABLE;
    }

    // Add history entry
    const historyEntry = {
      action: 'updated',
      by: actor.callsign,
      date: new Date().toISOString(),
      notes: updates.notes || 'Weapon information updated',
      changes: Object.keys(updates).filter(key => key !== 'history')
    };

    updates.history = [...(weapon.history || []), historyEntry];

    // Update weapon
    const updatedWeapon = await db.update('weapons', 'id', id, updates);

    // Log action
    const actionType = updates.assigned_to 
      ? ACTION_TYPES.WEAPON_ISSUED 
      : updates.assigned_to === null 
        ? ACTION_TYPES.WEAPON_RETURNED 
        : ACTION_TYPES.WEAPON_UPDATED;

    await logAssetAction(actionType, actor, 'weapon', id, {
      assigned_to: updates.assigned_to,
      status: updates.status
    });

    res.json({
      success: true,
      message: 'Weapon updated successfully',
      weapon: updatedWeapon
    });

  } catch (error) {
    console.error('Update weapon error:', error);
    res.status(500).json({
      error: 'Failed to update weapon',
      message: 'An error occurred while updating weapon'
    });
  }
});

/**
 * DELETE /api/weapons/:id
 * Delete weapon (requires manage_assets permission)
 */
router.delete('/:id', requirePermission(PERMISSIONS.MANAGE_ASSETS), async (req, res) => {
  try {
    const { id } = req.params;
    const actor = getCurrentUser(req);

    // Find weapon
    const weapon = await db.findOne('weapons', 'id', id);

    if (!weapon) {
      return res.status(404).json({
        error: 'Weapon not found',
        message: 'Weapon with specified ID not found'
      });
    }

    // Check if weapon is currently issued
    if (weapon.assigned_to) {
      return res.status(400).json({
        error: 'Weapon is issued',
        message: 'Cannot delete a weapon that is currently issued. Return it first.'
      });
    }

    // Delete weapon
    await db.delete('weapons', 'id', id);

    // Log action
    await logAssetAction(ACTION_TYPES.WEAPON_DELETED, actor, 'weapon', id, {
      type: weapon.type,
      serial: weapon.serial
    });

    res.json({
      success: true,
      message: 'Weapon deleted successfully'
    });

  } catch (error) {
    console.error('Delete weapon error:', error);
    res.status(500).json({
      error: 'Failed to delete weapon',
      message: 'An error occurred while deleting weapon'
    });
  }
});

/**
 * POST /api/weapons/:id/issue
 * Issue weapon to officer (requires manage_assets or assign_assets permission)
 */
router.post('/:id/issue', requirePermission(PERMISSIONS.ASSIGN_ASSETS), async (req, res) => {
  try {
    const { id } = req.params;
    const { callsign, notes } = req.body;
    const actor = getCurrentUser(req);

    if (!callsign) {
      return res.status(400).json({
        error: 'Missing callsign',
        message: 'Officer callsign is required'
      });
    }

    // Find weapon
    const weapon = await db.findOne('weapons', 'id', id);
    if (!weapon) {
      return res.status(404).json({
        error: 'Weapon not found',
        message: 'Weapon with specified ID not found'
      });
    }

    // Check if weapon is available
    if (weapon.status !== ASSET_STATUS.AVAILABLE) {
      return res.status(400).json({
        error: 'Weapon not available',
        message: `Weapon is currently ${weapon.status}`
      });
    }

    // Verify user exists
    const user = await db.findOne('users', 'callsign', callsign.toUpperCase());
    if (!user) {
      return res.status(404).json({
        error: 'User not found',
        message: 'Officer not found'
      });
    }

    // Issue weapon
    const historyEntry = {
      action: 'issued',
      by: actor.callsign,
      to: callsign.toUpperCase(),
      date: new Date().toISOString(),
      notes: notes || 'Weapon issued'
    };

    const updatedWeapon = await db.update('weapons', 'id', id, {
      assigned_to: callsign.toUpperCase(),
      status: ASSET_STATUS.ISSUED,
      history: [...(weapon.history || []), historyEntry]
    });

    // Log action
    await logAssetAction(ACTION_TYPES.WEAPON_ISSUED, actor, 'weapon', id, {
      to: callsign.toUpperCase()
    });

    res.json({
      success: true,
      message: 'Weapon issued successfully',
      weapon: updatedWeapon
    });

  } catch (error) {
    console.error('Issue weapon error:', error);
    res.status(500).json({
      error: 'Failed to issue weapon',
      message: 'An error occurred while issuing weapon'
    });
  }
});

/**
 * POST /api/weapons/:id/return
 * Return weapon from officer (requires manage_assets or assign_assets permission)
 */
router.post('/:id/return', requirePermission(PERMISSIONS.ASSIGN_ASSETS), async (req, res) => {
  try {
    const { id } = req.params;
    const { notes } = req.body;
    const actor = getCurrentUser(req);

    // Find weapon
    const weapon = await db.findOne('weapons', 'id', id);
    if (!weapon) {
      return res.status(404).json({
        error: 'Weapon not found',
        message: 'Weapon with specified ID not found'
      });
    }

    // Check if weapon is issued
    if (weapon.status !== ASSET_STATUS.ISSUED) {
      return res.status(400).json({
        error: 'Weapon not issued',
        message: 'Weapon is not currently issued'
      });
    }

    // Return weapon
    const historyEntry = {
      action: 'returned',
      by: actor.callsign,
      from: weapon.assigned_to,
      date: new Date().toISOString(),
      notes: notes || 'Weapon returned'
    };

    const updatedWeapon = await db.update('weapons', 'id', id, {
      assigned_to: null,
      status: ASSET_STATUS.AVAILABLE,
      history: [...(weapon.history || []), historyEntry]
    });

    // Log action
    await logAssetAction(ACTION_TYPES.WEAPON_RETURNED, actor, 'weapon', id, {
      from: weapon.assigned_to
    });

    res.json({
      success: true,
      message: 'Weapon returned successfully',
      weapon: updatedWeapon
    });

  } catch (error) {
    console.error('Return weapon error:', error);
    res.status(500).json({
      error: 'Failed to return weapon',
      message: 'An error occurred while returning weapon'
    });
  }
});

module.exports = router;
