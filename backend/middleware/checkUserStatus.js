import { User } from '../orm.js';
import { 
  ERROR_MESSAGES,
  getAccountInactiveNotification,
  getSubscriptionExpiredNotification,
  getSubscriptionNotStartedNotification,
  getUserNotAuthenticatedNotification,
  getUserNotFoundNotification,
  getInternalServerErrorNotification,
} from 'common-library';
import { createErrorResponse } from 'common-library';

/**
 * In-memory cache for user status and subscription data
 * Key: userId
 * Value: { status, subscriptionStartDate, subscriptionEndDate, cachedAt }
 */
const userStatusCache = new Map();

/**
 * Request deduplication map - prevents concurrent duplicate queries for the same user
 * Key: userId
 * Value: Promise resolving to status data
 */
const pendingQueries = new Map();

/**
 * Cache TTL in milliseconds (10 minutes)
 * Increased from 5 to 10 minutes to reduce database load
 */
const CACHE_TTL_MS = 10 * 60 * 1000;

/**
 * Cache invalidation - clears cache for a specific user
 * Should be called when user status or subscription dates are updated
 */
export const invalidateUserStatusCache = (userId) => {
  if (userId) {
    userStatusCache.delete(userId);
  }
};

/**
 * Clear all user status cache (useful for testing or bulk updates)
 */
export const clearUserStatusCache = () => {
  userStatusCache.clear();
};

/**
 * Get user status from cache or database
 * Uses request deduplication to prevent concurrent duplicate queries
 * @param {number} userId - User ID
 * @returns {Promise<{status: number, subscriptionStartDate: Date|null, subscriptionEndDate: Date|null}>}
 */
const getUserStatusData = async (userId) => {
  // Check cache first
  const cached = userStatusCache.get(userId);
  const now = Date.now();
  
  if (cached && (now - cached.cachedAt) < CACHE_TTL_MS) {
    // Return cached data if still valid
    return {
      status: cached.status,
      subscriptionStartDate: cached.subscriptionStartDate,
      subscriptionEndDate: cached.subscriptionEndDate,
    };
  }

  // Check if there's already a pending query for this user (request deduplication)
  const pendingQuery = pendingQueries.get(userId);
  if (pendingQuery) {
    // Wait for the existing query to complete instead of creating a new one
    return pendingQuery;
  }

  // Create a new query promise
  const queryPromise = (async () => {
    try {
      // Cache miss or expired - fetch from database
      // Note: Sequelize instance (imported from orm.js) is already a singleton with connection pooling
      // Connections are reused from the pool - no need to cache the connection separately
      // Using raw: true for better performance (plain objects instead of Sequelize model instances)
      const user = await User.findByPk(userId, {
        attributes: ['id', 'status', 'subscriptionStartDate', 'subscriptionEndDate'],
        raw: true, // Returns plain object - faster and uses less memory than Sequelize instances
      });

      if (!user) {
        return null;
      }

      // Prepare data for caching
      // Handle date conversion - database returns dates as strings or Date objects depending on driver
      const statusData = {
        status: user.status,
        subscriptionStartDate: user.subscriptionStartDate 
          ? (user.subscriptionStartDate instanceof Date 
              ? new Date(user.subscriptionStartDate) // Clone Date object
              : new Date(user.subscriptionStartDate)) // Convert string to Date
          : null,
        subscriptionEndDate: user.subscriptionEndDate 
          ? (user.subscriptionEndDate instanceof Date 
              ? new Date(user.subscriptionEndDate) // Clone Date object
              : new Date(user.subscriptionEndDate)) // Convert string to Date
          : null,
        cachedAt: Date.now(),
      };

      // Store in cache
      userStatusCache.set(userId, statusData);

      return {
        status: statusData.status,
        subscriptionStartDate: statusData.subscriptionStartDate,
        subscriptionEndDate: statusData.subscriptionEndDate,
      };
    } catch (error) {
      console.error(`Error fetching user status for userId ${userId}:`, error);
      // On error, return null to trigger proper error handling
      return null;
    } finally {
      // Remove from pending queries map when done
      pendingQueries.delete(userId);
    }
  })();

  // Store the promise in pending queries map
  pendingQueries.set(userId, queryPromise);

  return queryPromise;
};

/**
 * Check if user subscription is expired
 * @param {Date|null} subscriptionEndDate - Subscription end date
 * @returns {boolean} - True if expired, false otherwise
 */
const isSubscriptionExpired = (subscriptionEndDate) => {
  if (!subscriptionEndDate) {
    // No end date means unlimited subscription
    return false;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0); // Set to start of day for comparison

  const endDate = new Date(subscriptionEndDate);
  endDate.setHours(0, 0, 0, 0);

  return endDate < today;
};

/**
 * Check if user subscription has not started yet
 * @param {Date|null} subscriptionStartDate - Subscription start date
 * @returns {boolean} - True if not started, false otherwise
 */
const isSubscriptionNotStarted = (subscriptionStartDate) => {
  if (!subscriptionStartDate) {
    // No start date means subscription is active immediately
    return false;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const startDate = new Date(subscriptionStartDate);
  startDate.setHours(0, 0, 0, 0);

  return startDate > today;
};

/**
 * Middleware to check user active status and subscription expiry
 * This middleware should be used after requireAuth middleware
 * 
 * Checks:
 * 1. User active status (status === 1)
 * 2. Subscription expiry (subscriptionEndDate < today)
 * 3. Subscription start date (subscriptionStartDate > today)
 * 
 * Uses caching to optimize performance and reduce database queries
 * 
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 */
export const checkUserStatus = async (req, res, next) => {
  try {
    // Get user ID from authenticated session
    const userId = req.user?.id || req.user?.userId;

    if (!userId) {
      const notification = getUserNotAuthenticatedNotification();
      return res.status(401).json({
        ...createErrorResponse(notification, 401),
        authenticated: false,
      });
    }

    // Try to get status from session user first (if already loaded)
    // This avoids a database query if user data is already in session
    // passport.deserializeUser now includes subscription dates, so they should be in req.user
    let statusData = null;
    
    // Check if we have all required data in session (status and at least one subscription date field)
    // Note: subscription dates can be null, so we check if the property exists (not just if it's truthy)
    const hasStatusInSession = req.user?.status !== undefined;
    const hasSubscriptionDatesInSession = 
      'subscriptionStartDate' in (req.user || {}) || 
      'subscriptionEndDate' in (req.user || {});
    
    if (hasStatusInSession && hasSubscriptionDatesInSession) {
      // Use session data - subscription dates are now included in deserializeUser
      statusData = {
        status: req.user.status,
        subscriptionStartDate: req.user.subscriptionStartDate 
          ? (req.user.subscriptionStartDate instanceof Date 
              ? req.user.subscriptionStartDate 
              : new Date(req.user.subscriptionStartDate))
          : null,
        subscriptionEndDate: req.user.subscriptionEndDate 
          ? (req.user.subscriptionEndDate instanceof Date 
              ? req.user.subscriptionEndDate 
              : new Date(req.user.subscriptionEndDate))
          : null,
      };
      
      // Also update cache with session data to keep cache fresh
      const now = Date.now();
      userStatusCache.set(userId, {
        status: statusData.status,
        subscriptionStartDate: statusData.subscriptionStartDate,
        subscriptionEndDate: statusData.subscriptionEndDate,
        cachedAt: now,
      });
    } else {
      // Fetch from cache or database (with request deduplication)
      statusData = await getUserStatusData(userId);
    }

    if (!statusData) {
      const notification = getUserNotFoundNotification();
      return res.status(404).json(createErrorResponse(notification, 404));
    }

    // Check 1: User active status
    if (Number(statusData.status) !== 1) {
      // Invalidate cache on status check failure (user might have been deactivated)
      invalidateUserStatusCache(userId);
      
      // Get user role for appropriate message (try from session first, then fetch if needed)
      let userRole = req.user?.userRole?.role || null;
      if (!userRole && req.user?.userRoleId) {
        // If we have userRoleId but not role, we'd need to fetch it, but for now use default
        // This is a performance optimization - we can enhance later if needed
      }
      
      const notification = getAccountInactiveNotification(userRole);
      return res.status(403).json(createErrorResponse(notification, 403));
    }

    // Check 2: Subscription expiry
    if (isSubscriptionExpired(statusData.subscriptionEndDate)) {
      const notification = getSubscriptionExpiredNotification();
      return res.status(403).json(createErrorResponse(notification, 403));
    }

    // Check 3: Subscription not started
    if (isSubscriptionNotStarted(statusData.subscriptionStartDate)) {
      const notification = getSubscriptionNotStartedNotification();
      return res.status(403).json(createErrorResponse(notification, 403));
    }

    // All checks passed - attach status data to request for potential use in route handlers
    req.userStatus = statusData;
    
    // Continue to next middleware/route handler
    next();
  } catch (error) {
    console.error('Error in checkUserStatus middleware:', error);
    const notification = getInternalServerErrorNotification();
    return res.status(500).json(createErrorResponse(notification, 500));
  }
};

/**
 * Periodic cache cleanup - removes expired cache entries
 * This prevents memory leaks from stale cache entries
 * Should be called periodically (e.g., every 10 minutes)
 */
export const cleanupUserStatusCache = () => {
  const now = Date.now();
  let cleaned = 0;

  for (const [userId, cached] of userStatusCache.entries()) {
    if ((now - cached.cachedAt) >= CACHE_TTL_MS) {
      userStatusCache.delete(userId);
      cleaned++;
    }
  }

  // Also clean up any stale pending queries (shouldn't happen, but safety measure)
  // Pending queries should complete quickly, but if they're stuck, remove after 30 seconds
  for (const [userId, promise] of pendingQueries.entries()) {
    // Check if promise is still pending (this is a heuristic - we can't directly check promise state)
    // In practice, pending queries should complete in < 1 second, so we'll rely on the finally block
    // This cleanup is mainly for safety
  }

  if (cleaned > 0) {
    console.log(`Cleaned up ${cleaned} expired cache entries from userStatusCache`);
  }
};

// Run cache cleanup every 10 minutes
if (typeof setInterval !== 'undefined') {
  setInterval(cleanupUserStatusCache, 10 * 60 * 1000);
}
