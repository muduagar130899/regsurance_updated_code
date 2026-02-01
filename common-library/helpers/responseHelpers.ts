/**
 * Backend response helper functions
 * These helpers standardize API responses with notification metadata
 */

import type { NotificationMetadata } from '../constants/notificationTypes';

/**
 * Standard error response structure
 */
export interface ErrorResponse {
  success: false;
  notification: NotificationMetadata;
  statusCode: number;
  timestamp: string;
  data?: unknown;
}

/**
 * Standard success response structure (without notification)
 */
export interface SuccessResponse<T = unknown> {
  success: true;
  data: T;
  timestamp?: string;
}

/**
 * Create an error response with notification metadata
 * @param notification - Notification metadata (type, heading, message)
 * @param statusCode - HTTP status code
 * @param data - Optional additional data
 * @returns Formatted error response
 */
export const createErrorResponse = (
  notification: NotificationMetadata,
  statusCode: number,
  data?: unknown
): ErrorResponse => {
  return {
    success: false,
    notification,
    statusCode,
    timestamp: new Date().toISOString(),
    ...(data !== undefined && { data }),
  };
};

/**
 * Create a success response (no notification needed for data responses)
 * @param data - Response data
 * @param includeTimestamp - Whether to include timestamp (default: false)
 * @returns Formatted success response
 */
export const createSuccessResponse = <T = unknown>(
  data: T,
  includeTimestamp = false
): SuccessResponse<T> => {
  const response: SuccessResponse<T> = {
    success: true,
    data,
  };
  
  if (includeTimestamp) {
    response.timestamp = new Date().toISOString();
  }
  
  return response;
};

