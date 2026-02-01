/**
 * Centralized notification helper utilities
 * Single source of truth for status code to notification metadata mapping
 */

import type { NotificationMetadata } from '../constants/notifications';

/**
 * Backend response structure with notification metadata
 */
export interface BackendResponseWithNotification {
  success?: boolean;
  notification?: NotificationMetadata;
  statusCode?: number;
  message?: string; // Legacy support
  error?: string; // Legacy support
  data?: unknown;
  status?: number; // Axios response status (for error handling)
}

/**
 * Status code to notification heading mapping
 * Single source of truth for status code interpretations
 */
const STATUS_CODE_HEADINGS: Record<number, string> = {
  401: 'Authentication Error',
  403: 'Access Denied',
  404: 'Not Found',
  500: 'Server Error',
} as const;

/**
 * Status code to notification type mapping
 * Single source of truth for status code type interpretations
 */
const STATUS_CODE_TYPES: Record<number, NotificationMetadata['type']> = {
  401: 'error',
  403: 'error',
  404: 'warning',
  500: 'error',
} as const;

/**
 * Infer notification metadata from legacy response format
 * This is the single source of truth for status code to heading/type mapping
 * 
 * @param response - Backend response object (legacy format)
 * @returns Notification metadata with inferred heading and type based on status code
 */
export const inferNotificationFromLegacyResponse = (
  response: BackendResponseWithNotification
): NotificationMetadata => {
  const message = response.message || response.error || 'Something went wrong!';
  
  // Get status code from either statusCode (backend) or status (axios)
  const statusCode = response.statusCode || response.status;
  
  // Determine heading and type based on status code
  let heading = 'Oops';
  let type: NotificationMetadata['type'] = 'error';
  
  if (statusCode && STATUS_CODE_HEADINGS[statusCode]) {
    heading = STATUS_CODE_HEADINGS[statusCode];
  }
  
  if (statusCode && STATUS_CODE_TYPES[statusCode]) {
    type = STATUS_CODE_TYPES[statusCode];
  }
  
  // Handle success responses
  if (response.success === true) {
    type = 'success';
    heading = 'Success';
  }
  
  return {
    type,
    heading,
    message,
  };
};

/**
 * Extract notification from backend response
 * Handles both new format (with notification object) and legacy format
 * 
 * @param response - Backend response object
 * @returns Notification metadata if available, null otherwise
 */
export const extractNotification = (
  response: BackendResponseWithNotification | unknown
): NotificationMetadata | null => {
  if (!response || typeof response !== 'object') {
    return null;
  }

  const res = response as BackendResponseWithNotification;

  // New format: notification object exists
  if (res.notification && typeof res.notification === 'object') {
    const notification = res.notification as NotificationMetadata;
    if (
      notification.type &&
      notification.heading &&
      notification.message
    ) {
      return notification;
    }
  }

  // Legacy format: check for message/error fields and infer notification
  if (res.success === false || res.message || res.error) {
    return inferNotificationFromLegacyResponse(res);
  }

  return null;
};

/**
 * Default fallback notification for unexpected errors
 */
export const getDefaultErrorNotification = (): NotificationMetadata => {
  return {
    type: 'error',
    heading: 'Oops',
    message: 'Something went wrong!',
  };
};
