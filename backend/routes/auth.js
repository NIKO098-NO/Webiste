const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { comparePassword, hashPassword, validatePasswordStrength } = require('../utils/passwordUtils');
const { logAuthEvent, logAction, ACTION_TYPES } = require('../utils/logger');
const { loginLimiter, passwordLimiter } = require('../middleware/rateLimiter');
const { requireLogin } = require('../middleware/auth');

/**
 * POST /api/login
 * Authenticate user and create session
 */
router.post('/login', loginLimiter, async (req, res) => {
  try {
    const { callsign, password } = req.body;

    // Validate input
    if (!callsign || !password) {
      await logAuthEvent('login', callsign || 'unknown', false, { reason: 'Missing credentials' });
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Callsign and password are required'
      });
    }

    // Find user
    const user = await db.findOne('users', 'callsign', callsign.toUpperCase());

    if (!user) {
      await logAuthEvent('login', callsign, false, { reason: 'User not found' });
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Invalid callsign or password'
      });
    }

    // Check if user is suspended or terminated
    if (user.status === 'Suspended' || user.status === 'Terminated') {
      await logAuthEvent('login', callsign, false, { reason: `Account ${user.status}` });
      return res.status(403).json({
        error: 'Forbidden',
        message: `Your account is ${user.status}. Please contact a Director.`
      });
    }

    // Verify password
    const isValidPassword = await comparePassword(password, user.password);

    if (!isValidPassword) {
      await logAuthEvent('login', callsign, false, { reason: 'Invalid password' });
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Invalid callsign or password'
      });
    }

    // Create session
    req.session.user = {
      callsign: user.callsign,
      name: user.name,
      rank: user.rank,
      division: user.division,
      badge: user.badge,
      permissions: user.permissions || [],
      status: user.status
    };

    // Log successful login
    await logAuthEvent('login', callsign, true);

    // Return user info (without password)
    const { password: _, ...userWithoutPassword } = user;

    res.json({
      success: true,
      message: 'Login successful',
      user: userWithoutPassword
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'An error occurred during login'
    });
  }
});

/**
 * POST /api/logout
 * Destroy user session
 */
router.post('/logout', requireLogin, async (req, res) => {
  try {
    const callsign = req.session.user.callsign;

    // Destroy session
    req.session.destroy((err) => {
      if (err) {
        console.error('Logout error:', err);
        return res.status(500).json({
          error: 'Internal Server Error',
          message: 'An error occurred during logout'
        });
      }

      // Log logout
      logAuthEvent('logout', callsign, true);

      res.json({
        success: true,
        message: 'Logout successful'
      });
    });

  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'An error occurred during logout'
    });
  }
});

/**
 * GET /api/sessionNow let me create the routes. Starting with auth routes:

<create_file>
<path>backend/routes/auth.js</path>
<content>
const express = require('express');
const router = express.Router();

const db = require('../config/database');
const { comparePassword, hashPassword, validatePasswordStrength } = require('../utils/passwordUtils');
const { logAuthEvent, ACTION_TYPES } = require('../utils/logger');
const { loginLimiter, passwordLimiter } = require('../middleware/rateLimiter');
const { requireLogin } = require('../middleware/auth');

/**
 * POST /api/login
 * Authenticate user and create session
 */
router.post('/login', loginLimiter, async (req, res) => {
  try {
    const { callsign, password } = req.body;

    // Validate input
    if (!callsign || !password) {
      return res.status(400).json({
        error: 'Missing credentials',
        message: 'Callsign and password are required'
      });
    }

    // Find user by callsign
    const user = await db.findOne('users', 'callsign', callsign.toUpperCase());

    if (!user) {
      await logAuthEvent('login', callsign, false, { reason: 'user_not_found' });
      return res.status(401).json({
        error: 'Invalid credentials',
        message: 'Invalid callsign or password'
      });
    }

    // Check if user is active
    if (user.status !== 'Active') {
      await logAuthEvent('login', callsign, false, { reason: 'user_inactive', status: user.status });
      return res.status(401).json({
        error: 'Account inactive',
        message: 'Your account is not active. Please contact a Director.'
      });
    }

    // Verify password
    const isValidPassword = await comparePassword(password, user.password);

    if (!isValidPassword) {
      await logAuthEvent('login', callsign, false, { reason: 'invalid_password' });
      return res.status(401).json({
        error: 'Invalid credentials',
        message: 'Invalid callsign or password'
      });
    }

    // Create session
    req.session.user = {
      callsign: user.callsign,
      name: user.name,
      rank: user.rank,
      division: user.division,
      badge: user.badge,
      permissions: user.permissions || []
    };

    // Log successful login
    await logAuthEvent('login', callsign, true);

    res.json({
      success: true,
      message: 'Login successful',
      user: req.session.user
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      error: 'Login failed',
      message: 'An error occurred during login'
    });
  }
});

/**
 * POST /api/logout
 * Destroy user session
 */
router.post('/logout', requireLogin, async (req, res) => {
  try {
    const callsign = req.session.user.callsign;

    // Log logout
    await logAuthEvent('logout', callsign, true);

    // Destroy session
    req.session.destroy((err) => {
      if (err) {
        console.error('Session destroy error:', err);
        return res.status(500).json({
          error: 'Logout failed',
          message: 'An error occurred during logout'
        });
      }

      res.clearCookie('connect.sid');
      res.json({
        success: true,
        message: 'Logout successful'
      });
    });

  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      error: 'Logout failed',
      message: 'An error occurred during logout'
    });
  }
});

/**
 * POST /api/change-password
 * Change current user's password
 */
router.post('/change-password', requireLogin, passwordLimiter, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const callsign = req.session.user.callsign;

    // Validate input
    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        error: 'Missing fields',
        message: 'Current password and new password are required'
      });
    }

    // Validate new password strength
    const passwordValidation = validatePasswordStrength(newPassword);
    if (!passwordValidation.valid) {
      return res.status(400).json({
        error: 'Weak password',
        message: passwordValidation.message
      });
    }

    // Find user
    const user = await db.findOne('users', 'callsign', callsign);

    if (!user) {
      return res.status(404).json({
        error: 'User not found',
        message: 'User account not found'
      });
    }

    // Verify current password
    const isValidCurrentPassword = await comparePassword(currentPassword, user.password);

    if (!isValidCurrentPassword) {
      return res.status(401).json({
        error: 'Invalid current password',
        message: 'Current password is incorrect'
      });
    }

    // Hash new password
    const hashedNewPassword = await hashPassword(newPassword);

    // Update user
    await db.update('users', 'callsign', callsign, {
      password: hashedNewPassword
    });

    // Log password change
    await logAuthEvent('password_changed', callsign, true);

    res.json({
      success: true,
      message: 'Password changed successfully'
    });

  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      error: 'Password change failed',
      message: 'An error occurred while changing password'
    });
  }
});

/**
 * GET /api/session
 * Get current session info
 */
router.get('/session', (req, res) => {
  if (req.session && req.session.user) {
    res.json({
      authenticated: true,
      user: req.session.user
    });
  } else {
    res.json({
      authenticated: false,
      user: null
    });
  }
});

module.exports = router;
