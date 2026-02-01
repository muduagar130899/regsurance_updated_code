/**
 * Activity Type Constants
 * Used for logging user and data activities
 */

export const USER_ACTIVITY_TYPE = {
  CREATE: 'CREATE',
  DELETE: 'DELETE',
  ACTIVATE: 'ACTIVATE',
  DEACTIVATE: 'DEACTIVATE',
  UPDATE: 'UPDATE',
  LOGIN: 'LOGIN',
  LOGOUT: 'LOGOUT',
} as const;

export type UserActivityType = typeof USER_ACTIVITY_TYPE[keyof typeof USER_ACTIVITY_TYPE];

export const DATA_ACTIVITY_TYPE = {
  UPLOAD: 'UPLOAD',
  UPDATE: 'UPDATE',
  DOWNLOAD: 'DOWNLOAD',
} as const;

export type DataActivityType = typeof DATA_ACTIVITY_TYPE[keyof typeof DATA_ACTIVITY_TYPE];
