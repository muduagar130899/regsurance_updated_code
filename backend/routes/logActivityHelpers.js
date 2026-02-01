import { LogUserActivity, LogDataActivity } from '../orm.js';
import { USER_ACTIVITY_TYPE, DATA_ACTIVITY_TYPE } from 'common-library';

/**
 * Log a user activity
 * @param {number} userId - The user ID who is the subject of the activity
 * @param {string} activityType - One of USER_ACTIVITY_TYPE values
 * @param {number|null} performedByUserId - The user ID who performed the activity (for ACTIVATE, DEACTIVATE, DELETE)
 */
export const logUserActivity = async (userId, activityType, performedByUserId = null) => {
  try {
    await LogUserActivity.create({
      user_id: userId,
      user_activity_type: activityType,
      performed_by_user_id: performedByUserId,
    });
  } catch (error) {
    console.error('Error logging user activity:', error);
    // Don't throw - logging should not break the main flow
  }
};

/**
 * Log a data activity
 * @param {number} userId - The user ID who performed the data activity
 * @param {string} activityType - One of DATA_ACTIVITY_TYPE values
 */
export const logDataActivity = async (userId, activityType) => {
  try {
    await LogDataActivity.create({
      user_id: userId,
      user_activity_type: activityType,
    });
  } catch (error) {
    console.error('Error logging data activity:', error);
    // Don't throw - logging should not break the main flow
  }
};

export { USER_ACTIVITY_TYPE, DATA_ACTIVITY_TYPE };
