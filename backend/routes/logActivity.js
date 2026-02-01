import express from "express";
import { LogUserActivity, LogDataActivity, User, UserRole } from '../orm.js';
import { requireAuth } from './auth.js';
import { checkUserStatus } from '../middleware/checkUserStatus.js';
import { USER_ROLES, GLOBAL_ENV } from 'common-library';

const router = express.Router();

const isSuperAdminModeEnabled = GLOBAL_ENV?.FEATURE_FLAGS?.SUPERADMIN_MODE === true;

/**
 * Helper function to check if user is superadmin
 * Returns true if:
 * 1. User's role is SUPERADMIN, OR
 * 2. SUPERADMIN_MODE feature flag is enabled
 */
const isSuperAdmin = async (req) => {
  // If SUPERADMIN_MODE is enabled, grant access
  if (isSuperAdminModeEnabled) {
    return true;
  }
  
  if (!req.user) return false;
  
  const userId = req.user.id || req.user.userId;
  if (!userId) return false;
  
  const user = await User.findByPk(userId, {
    include: [{ model: UserRole, as: 'userRole' }]
  });
  
  if (!user || !user.userRole) return false;
  
  return user.userRole.role === USER_ROLES.SUPERADMIN;
};

/**
 * GET /api/logs/get-user-activity
 * Fetch user activity logs (superadmin only)
 */
router.get('/get-user-activity', requireAuth, checkUserStatus, async (req, res) => {
  try {
    // Check if user is superadmin
    if (!(await isSuperAdmin(req))) {
      return res.status(403).json({
        success: false,
        error: 'Access denied. Superadmin only.'
      });
    }

    const { limit = 100, offset = 0 } = req.query;

    const activities = await LogUserActivity.findAll({
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'name', 'email']
        },
        {
          model: User,
          as: 'performedBy',
          attributes: ['id', 'name', 'email'],
          required: false
        }
      ],
      order: [['created_at', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    const total = await LogUserActivity.count();

    res.status(200).json({
      success: true,
      data: activities,
      total,
      limit: parseInt(limit),
      offset: parseInt(offset)
    });
  } catch (error) {
    console.error('Error fetching user activity logs:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      details: error.message
    });
  }
});

/**
 * GET /api/logs/get-data-activity
 * Fetch data activity logs (superadmin only)
 */
router.get('/get-data-activity', requireAuth, checkUserStatus, async (req, res) => {
  try {
    // Check if user is superadmin
    if (!(await isSuperAdmin(req))) {
      return res.status(403).json({
        success: false,
        error: 'Access denied. Superadmin only.'
      });
    }

    const { limit = 100, offset = 0 } = req.query;

    const activities = await LogDataActivity.findAll({
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'name', 'email']
        }
      ],
      order: [['created_at', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    const total = await LogDataActivity.count();

    res.status(200).json({
      success: true,
      data: activities,
      total,
      limit: parseInt(limit),
      offset: parseInt(offset)
    });
  } catch (error) {
    console.error('Error fetching data activity logs:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      details: error.message
    });
  }
});

export default router;
