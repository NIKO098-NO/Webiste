const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { logAssetAction, ACTION_TYPES } = require('../utils/logger');
const { requireLogin, requirePermission, getCurrentUser } = require('../middleware/auth');
const { validateAssetInput } = require('../middleware/validation');
const { PERMISSIONS, ASSET_STATUS } = require('../config/permissions');

/**
 * GET /api/vehicles
 * Get all vehicles
 */
router.get('/', requireLogin, async (req, res) => {
  try {
    const { division, condition, assigned_to, search } = req.query;
    
    let vehicles = await db.read('vehicles');

    // Filter by division
    if (division) {
      vehicles = vehicles.filter(vehicle => vehicle.division === division);
    }

    // Filter by condition
    if (condition) {
      vehicles = vehicles.filter(vehicle => vehicle.condition === condition);
    }

    // Filter by assigned officer
    if (assigned_to) {
      vehicles = vehicles.filter(vehicle => vehicle.assigned_to === assigned_to.toUpperCase());
    }

    // Search by unit, model, or plate
    if (search) {
      const searchLower = search.toLowerCase();
      vehicles = vehicles.filter(vehicle => 
        vehicle.unit.toLowerCase().includes(searchLower) ||
        vehicle.model.toLowerCase().includes(searchLower) ||
        vehicle.plate.toLowerCase().includes(searchLower)
      );
    }

    res.json({
      success: true,
      count: vehicles.length,
      vehicles
    });

  } catch (error) {
    console.error('Get vehicles error:', error);
    res.status(500).json({
      error: 'Failed to retrieve vehicles',
      message: 'An error occurred while retrieving vehicles'
    });
  }
});

/**
 * GET /api/vehicles/:unit
 * Get specific vehicle by unit number
 */
router.get('/:unit', requireLogin, async (req, res) => {
  try {
    const { unit } = req.params;
    
    const vehicle = await db.findOne('vehicles', 'unit', unit);

    if (!vehicle) {
      return res.status(404).json({
        error: 'Vehicle not found',
        message: 'Vehicle with specified unit number not found'
      });
    }

    res.json({
      success: true,
      vehicle
    });

  } catch (error) {
    console.error('Get vehicle error:', error);
    res.status(500).json({
      error: 'Failed to retrieve vehicle',
      message: 'An error occurred while retrieving vehicle'
    });
  }
});

/**
 * POST /api/vehicles
 * Create new vehicle (requires manage_assets permission)
 */
router.post('/', requirePermission(PERMISSIONS.MANAGE_ASSETS), validateAssetInput, async (req, res) => {
  try {
    const { unit, model, plate, division, equipment } = req.body;
    const actor = getCurrentUser(req);

    // Validate required fields
    if (!unit || !model || !plate || !division) {
      return res.status(400).json({
        error: 'Missing required fields',
        message: 'Unit, model, plate, and division are required'
      });
    }

    // Check if vehicle unit already exists
    const existingVehicle = await db.findOne('vehicles', 'unit', unit);
    if (existingVehicle) {
      return res.status(409).json({
        error: 'Vehicle unit already exists',
        message: 'A vehicle with this unit number already exists'
      });
    }

    // Create vehicle object
    const newVehicle = {
      unit,
      model,
      plate,
      assigned_to: null,
      condition: 'Good',
      division,
      equipment: equipment || [],
      history: [
        {
          action: 'created',
          by: actor.callsign,
          date: new Date().toISOString(),
          notes: 'Vehicle added to fleet'
        }
      ]
    };

    // Save vehicle
    await db.insert('vehicles', newVehicle);

    // Log action
    await logAssetAction(ACTION_TYPES.VEHICLE_CREATED, actor, 'vehicle', unit, {
      model,
      division
    });

    res.status(201).json({
      success: true,
      message: 'Vehicle created successfully',
      vehicle: newVehicle
    });

  } catch (error) {
    console.error('Create vehicle error:', error);
    res.status(500).json({
      error: 'Failed to create vehicle',
      message: 'An error occurred while creating vehicle'
    });
  }
});

/**
 * PUT /api/vehicles/:unit
 * Update vehicle (requires manage_assets permission)
 */
router.put('/:unit', requirePermission(PERMISSIONS.MANAGE_ASSETS), validateAssetInput, async (req, res) => {
  try {
    const { unit } = req.params;
    const updates = req.body;
    const actor = getCurrentUser(req);

    // Find vehicle
    const vehicle = await db.findOne('vehicles', 'unit', unit);

    if (!vehicle) {
      return res.status(404).json({
        error: 'Vehicle not found',
        message: 'Vehicle with specified unit number not found'
      });
    }

    // Don't allow changing unit number
    delete updates.unit;

    // If assigning/unassigning, verify user exists
    if (updates.assigned_to) {
      const user = await db.findOne('users', 'callsign', updates.assigned_to.toUpperCase());
      if (!user) {
        return res.status(404).json({
          error: 'User not found',
          message: 'Cannot assign vehicle to non-existent user'
        });
      }
      updates.assigned_to = updates.assigned_to.toUpperCase();
    }

    // Add history entry
    const historyEntry = {
      action: 'updated',
      by: actor.callsign,
      date: new Date().toISOString(),
      notes: updates.notes || 'Vehicle information updated',
      changes: Object.keys(updates).filter(key => key !== 'history')
    };

    updates.history = [...(vehicle.history || []), historyEntry];

    // Update vehicle
    const updatedVehicle = await db.update('vehicles', 'unit', unit, updates);

    // Log action
    const actionType = updates.assigned_to && !vehicle.assigned_to
      ? ACTION_TYPES.VEHICLE_ASSIGNED 
      : updates.assigned_to === null && vehicle.assigned_to
        ? ACTION_TYPES.VEHICLE_UNASSIGNED 
        : ACTION_TYPES.VEHICLE_UPDATED;

    await logAssetAction(actionType, actor, 'vehicle', unit, {
      assigned_to: updates.assigned_to,
      condition: updates.condition
    });

    res.json({
      success: true,
      message: 'Vehicle updated successfully',
      vehicle: updatedVehicle
    });

  } catch (error) {
    console.error('Update vehicle error:', error);
    res.status(500).json({
      error: 'Failed to update vehicle',
      message: 'An error occurred while updating vehicle'
    });
  }
});

/**
 * DELETE /api/vehicles/:unit
 * Delete vehicle (requires manage_assets permission)
 */
router.delete('/:unit', requirePermission(PERMISSIONS.MANAGE_ASSETS), async (req, res) => {
  try {
    const { unit } = req.params;
    const actor = getCurrentUser(req);

    // Find vehicle
    const vehicle = await db.findOne('vehicles', 'unit', unit);

    if (!vehicle) {
      return res.status(404).json({
        error: 'Vehicle not found',
        message: 'Vehicle with specified unit number not found'
      });
    }

    // Check if vehicle is currently assigned
    if (vehicle.assigned_to) {
      return res.status(400).json({
        error: 'Vehicle is assigned',
        message: 'Cannot delete a vehicle that is currently assigned. Unassign it first.'
      });
    }

    // Delete vehicle
    await db.delete('vehicles', 'unit', unit);

    // Log action
    await logAssetAction(ACTION_TYPES.VEHICLE_DELETED, actor, 'vehicle', unit, {
      model: vehicle.model,
      plate: vehicle.plate
    });

    res.json({
      success: true,
      message: 'Vehicle deleted successfully'
    });

  } catch (error) {
    console.error('Delete vehicle error:', error);
    res.status(500).json({
      error: 'Failed to delete vehicle',
      message: 'An error occurred while deleting vehicle'
    });
  }
});

/**
 * POST /api/vehicles/:unit/assign
 * Assign vehicle to officer (requires manage_assets or assign_assets permission)
 */
router.post('/:unit/assign', requirePermission(PERMISSIONS.ASSIGN_ASSETS), async (req, res) => {
  try {
    const { unit } = req.params;
    const { callsign, notes } = req.body;
    const actor = getCurrentUser(req);

    if (!callsign) {
      return res.status(400).json({
        error: 'Missing callsign',
        message: 'Officer callsign is required'
      });
    }

    // Find vehicle
    const vehicle = await db.findOne('vehicles', 'unit', unit);
    if (!vehicle) {
      return res.status(404).json({
        error: 'Vehicle not found',
        message: 'Vehicle with specified unit number not found'
      });
    }

    // Check if vehicle is already assigned
    if (vehicle.assigned_to) {
      return res.status(400).json({
        error: 'Vehicle already assigned',
        message: `Vehicle is currently assigned to ${vehicle.assigned_to}`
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

    // Assign vehicle
    const historyEntry = {
      action: 'assigned',
      by: actor.callsign,
      to: callsign.toUpperCase(),
      date: new Date().toISOString(),
      notes: notes || 'Vehicle assigned'
    };

    const updatedVehicle = await db.update('vehicles', 'unit', unit, {
      assigned_to: callsign.toUpperCase(),
      history: [...(vehicle.history || []), historyEntry]
    });

    // Log action
    await logAssetAction(ACTION_TYPES.VEHICLE_ASSIGNED, actor, 'vehicle', unit, {
      to: callsign.toUpperCase()
    });

    res.json({
      success: true,
      message: 'Vehicle assigned successfully',
      vehicle: updatedVehicle
    });

  } catch (error) {
    console.error('Assign vehicle error:', error);
    res.status(500).json({
      error: 'Failed to assign vehicle',
      message: 'An error occurred while assigning vehicle'
    });
  }
});

/**
 * POST /api/vehicles/:unit/unassign
 * Unassign vehicle from officer (requires manage_assets or assign_assets permission)
 */
router.post('/:unit/unassign', requirePermission(PERMISSIONS.ASSIGN_ASSETS), async (req, res) => {
  try {
    const { unit } = req.params;
    const { notes } = req.body;
    const actor = getCurrentUser(req);

    // Find vehicle
    const vehicle = await db.findOne('vehicles', 'unit', unit);
    if (!vehicle) {
      return res.status(404).json({
        error: 'Vehicle not found',
        message: 'Vehicle with specified unit number not found'
      });
    }

    // Check if vehicle is assigned
    if (!vehicle.assigned_to) {
      return res.status(400).json({
        error: 'Vehicle not assigned',
        message: 'Vehicle is not currently assigned'
      });
    }

    // Unassign vehicle
    const historyEntry = {
      action: 'unassigned',
      by: actor.callsign,
      from: vehicle.assigned_to,
      date: new Date().toISOString(),
      notes: notes || 'Vehicle unassigned'
    };

    const updatedVehicle = await db.update('vehicles', 'unit', unit, {
      assigned_to: null,
      history: [...(vehicle.history || []), historyEntry]
    });

    // Log action
    await logAssetAction(ACTION_TYPES.VEHICLE_UNASSIGNED, actor, 'vehicle', unit, {
      from: vehicle.assigned_to
    });

    res.json({
      success: true,
      message: 'Vehicle unassigned successfully',
      vehicle: updatedVehicle
    });

  } catch (error) {
    console.error('Unassign vehicle error:', error);
    res.status(500).json({
      error: 'Failed to unassign vehicle',
      message: 'An error occurred while unassigning vehicle'
    });
  }
});

module.exports = router;
