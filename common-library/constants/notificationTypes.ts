/**
 * Notification types for backend responses
 * These types are used to determine how notifications should be displayed in the frontend
 */
export const NOTIFICATION_TYPE = {
  SUCCESS: 'success',
  ERROR: 'error',
  WARNING: 'warning',
  INFO: 'info',
} as const;

export type NotificationType = typeof NOTIFICATION_TYPE[keyof typeof NOTIFICATION_TYPE];

/**
 * Notification metadata structure for backend responses
 */
export interface NotificationMetadata {
  type: NotificationType;
  heading: string;
  message: string;
}
