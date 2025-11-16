const express = require('express');
const router = express.Router();
const { getLogs } = require('../utils/logger');
const { requirePermission } = require('../middleware/auth');
const { PERMISSIONS } = require('../config/permissions');

/**
 * GET /api/logs
 * Get audit logs (requires view_logs permission)
 */
router.get('/', requirePermission(PERMISSIONS.VIEW_LOGS), async (req, res) => {
  try {
    const { actor, action, startDate, endDate, limit } = req.query;

    // Build filters
    const filters = {};
    
    if (actor) {
      filters.actor = actor.toUpperCase();
    }
    
    if (action) {
      filters.action = action;
    }
    
    if (startDate) {
      filters.startDate = startDate;
    }
    
    if (endDate) {
      filters.endDate = endDate;
    }

    // Get logs
    let logs = await getLogs(filters);

    // Apply limit if specified
    if (limit) {
      const limitNum = parseInt(limit);
      if (!isNaN(limitNum) && limitNum > 0) {
        logs = logs.slice(0, limitNum);
      }
    }

    res.json({
      success: true,
      count: logs.length,
      logs
    });

  } catch (error) {
    console.error('Get logs error:', error);
    res.status(500).json({
      error: 'Failed to retrieve logs',
      message: 'An error occurred while retrieving logs'
    });
  }
});

/**
 * GET /api/logs/actions
 * Get list of available action types
 */
router.get('/actions', requirePermission(PERMISSIONS.VIEW_LOGS), async (req, res) => {
  try {
    const logs = await getLogs();
    
    // Extract unique action types
    const actionTypes = [...new Set(logs.map(log => log.action))].sort();

    res.json({
      success: true,
      actions: actionTypes
    });

  } catch (error) {
    console.error('Get action types error:', error);
    res.status(500).json({
      error: 'Failed to retrieve action types',
      message: 'An error occurred while retrieving action types'
    });
  }
});

/**
 * GET /api/logs/actors
 * Get list of actors who have performed actions
 */
router.get('/actors', requirePermission(PERMISSIONS.VIEW_LOGS), async (req, res) => {
  try {
    const logs = await getLogs();
    
    // Extract unique actors
    const actors = [...new Set(logs.map(log => log.actor))].sort();

    res.json({
      success: true,
      actors
    });

  } catch (error) {
    console.error('Get actors error:', error);
    res.status(500).json({
      error: 'Failed to retrieve actors',
      message: 'An error occurred while retrieving actors'
    });
  }
});

/**
 * GET /api/logs/stats
 * Get log statistics
 */
router.get('/stats', requirePermission(PERMISSIONS.VIEW_LOGS), async (req, res) => {
  try {
    const logs = await getLogs();

    // Calculate statistics
    const stats = {
      totalLogs: logs.length,
      actionCounts: {},
      actorCounts: {},
      recentActivity: logs.slice(0, 10)
    };

    // Count actions
    logs.forEach(log => {
      stats.actionCounts[log.action] = (stats.actionCounts[log.action] || 0) + 1;
      stats.actorCounts[log.actor] = (stats.actorCounts[log.actor] || 0) + 1;
    });

    res.json({
      success: true,
      stats
    });

  } catch (error) {
    console.error('Get log stats error:', error);
    res.status(500).json({
      error: 'Failed to retrieve log statistics',
      message: 'An error occurred while retrieving log statistics'
    });
  }
});

module.exports = router;
