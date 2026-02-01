/**
 * Frontend notification constants
 * All notification messages used across the frontend application
 * Each notification includes type, heading, and message
 */

export interface NotificationMetadata {
  type: 'success' | 'error' | 'warning' | 'info';
  heading: string;
  message: string;
}

/**
 * Search & Download Notifications
 */
export const SEARCH_NOTIFICATIONS = {
  SEARCH_SUCCESSFUL: (count: number): NotificationMetadata => ({
    type: 'success',
    heading: 'Search Successful',
    message: `Found ${count} matching record${count > 1 ? 's' : ''}`,
  }),
  SEARCH_COMPLETE: (found: number, notFound: number): NotificationMetadata => ({
    type: 'success',
    heading: 'Search Complete',
    message: `Found data for ${found} SKU(s), ${notFound} SKU(s) not found.`,
  }),
  NO_RESULTS: (message?: string): NotificationMetadata => ({
    type: 'info',
    heading: 'No Results',
    message: message || 'No records found for this search term.',
  }),
  NO_RESULTS_MULTIPLE: (count: number): NotificationMetadata => ({
    type: 'info',
    heading: 'No Results',
    message: `No data found for any of the ${count} SKU(s).`,
  }),
  SEARCH_REQUIRED: {
    type: 'warning',
    heading: 'Search Required',
    message: 'Enter an ID to search!',
  } as NotificationMetadata,
  AUTHENTICATION_ERROR_SEARCH: {
    type: 'error',
    heading: 'Authentication Error',
    message: 'Please log in to search for SKUs.',
  } as NotificationMetadata,
  SEARCH_IN_PROGRESS: {
    type: 'error',
    heading: 'Search in Progress',
    message: 'Please wait for the current search to complete.',
  } as NotificationMetadata,
} as const;

/**
 * Download Notifications
 */
export const DOWNLOAD_NOTIFICATIONS = {
  DOWNLOAD_COMPLETE: {
    type: 'success',
    heading: 'Download Complete',
    message: 'Excel file has been downloaded successfully.',
  } as NotificationMetadata,
  DOWNLOAD_FAILED: {
    type: 'error',
    heading: 'Download Failed',
    message: 'Failed to download Excel file. Please try again.',
  } as NotificationMetadata,
  NO_SELECTION: {
    type: 'warning',
    heading: 'No Selection',
    message: 'Please select at least one column to download.',
  } as NotificationMetadata,
  NO_DATA_DOWNLOAD: {
    type: 'warning',
    heading: 'No Data',
    message: 'No data available to download.',
  } as NotificationMetadata,
} as const;

/**
 * File Upload Notifications
 */
export const UPLOAD_NOTIFICATIONS = {
  UPLOAD_SUCCESSFUL: (message?: string): NotificationMetadata => ({
    type: 'success',
    heading: 'Upload Successful',
    message: message || 'File uploaded successfully!',
  }),
  UPLOAD_FAILED: {
    type: 'error',
    heading: 'Upload Failed',
    message: 'Failed to upload file. Please try again.',
  } as NotificationMetadata,
  FILE_REMOVED: {
    type: 'success',
    heading: 'File Removed',
    message: 'File removed successfully',
  } as NotificationMetadata,
  MULTIPLE_FILES: {
    type: 'error',
    heading: 'Multiple Files',
    message: 'Please select only one file at a time',
  } as NotificationMetadata,
  INVALID_FILE_TYPE: {
    type: 'error',
    heading: 'Invalid File Type',
    message: 'Please select only Excel files (.xlsx or .xls)',
  } as NotificationMetadata,
  INVALID_FILE: {
    type: 'error',
    heading: 'Invalid File',
    message: 'The Excel file appears to be empty.',
  } as NotificationMetadata,
  NO_SKUS_FOUND: {
    type: 'error',
    heading: 'No SKUs Found',
    message: 'No valid SKUs found in the Excel file.',
  } as NotificationMetadata,
  NO_FILE: {
    type: 'error',
    heading: 'No File',
    message: 'Please select an Excel file first.',
  } as NotificationMetadata,
} as const;

/**
 * User Management Notifications
 */
export const USER_NOTIFICATIONS = {
  USER_CREATED: (message?: string, email?: string): NotificationMetadata => ({
    type: 'success',
    heading: 'User Created',
    message: message || `User with email ${email} has been created successfully`,
  }),
  END_USER_CREATED: (message?: string): NotificationMetadata => ({
    type: 'success',
    heading: 'End User Created',
    message: message || 'End user has been created successfully',
  }),
  USER_DELETED: (message?: string): NotificationMetadata => ({
    type: 'success',
    heading: 'User Deleted',
    message: message || 'User has been deleted successfully',
  }),
  USER_UPDATED: {
    type: 'success',
    heading: 'User Updated',
    message: 'User updated successfully',
  } as NotificationMetadata,
  STATUS_UPDATED: (message?: string): NotificationMetadata => ({
    type: 'success',
    heading: 'Status Updated',
    message: message || 'User status has been updated',
  }),
  OPERATION_FAILED: {
    type: 'error',
    heading: 'Error',
    message: 'Operation failed',
  } as NotificationMetadata,
} as const;

/**
 * Column Selection Notifications
 */
export const COLUMN_NOTIFICATIONS = {
  COLUMNS_SAVED: (count: number, viewType: string): NotificationMetadata => ({
    type: 'success',
    heading: 'Columns Saved',
    message: `Successfully saved ${count} selected columns for ${viewType} SKU view.`,
  }),
  SAVE_FAILED: {
    type: 'error',
    heading: 'Save Failed',
    message: 'Failed to save selected columns. Please try again.',
  } as NotificationMetadata,
  SAVE_FAILED_NO_UPLOAD_ID: {
    type: 'error',
    heading: 'Save Failed',
    message: 'No upload ID available. Please search for a SKU first.',
  } as NotificationMetadata,
  NO_SELECTION_SAVE: {
    type: 'warning',
    heading: 'No Selection',
    message: 'Please select at least one column to save.',
  } as NotificationMetadata,
} as const;

/**
 * Authentication Notifications
 */
export const AUTH_NOTIFICATIONS = {
  LOGOUT_SUCCESS: {
    type: 'success',
    heading: 'Logout',
    message: 'Logged out successfully',
  } as NotificationMetadata,
  LOGOUT_FAILED: {
    type: 'error',
    heading: 'Logout Failed',
    message: 'Please try again',
  } as NotificationMetadata,
  AUTHENTICATION_ERROR: {
    type: 'error',
    heading: 'Authentication Error',
    message: 'Failed to complete authentication. Please try again.',
  } as NotificationMetadata,
  INVALID_EMAIL: (message: string): NotificationMetadata => ({
    type: 'error',
    heading: 'Invalid Email',
    message,
  }),
  GOOGLE_SSO_FAILED: {
    type: 'error',
    heading: 'Google SSO Failed',
    message: 'Failed to initiate Google authentication. Please try again.',
  } as NotificationMetadata,
} as const;

/**
 * Data Management Notifications
 */
export const DATA_NOTIFICATIONS = {
  NO_DATA_AVAILABLE: {
    type: 'warning',
    heading: 'No Data',
    message: 'No data available in the latest upload.',
  } as NotificationMetadata,
  CLEANUP_TRIGGERED: {
    type: 'success',
    heading: 'Cleanup Triggered',
    message: 'Cleanup process has been initiated successfully',
  } as NotificationMetadata,
  TRIGGER_FAILED: {
    type: 'error',
    heading: 'Trigger Failed',
    message: 'Failed to trigger cleanup. Please try again.',
  } as NotificationMetadata,
  ACCESS_DENIED: {
    type: 'error',
    heading: 'Access Denied',
    message: 'Only super admins can trigger cleanup',
  } as NotificationMetadata,
  INVALID_STATUS: {
    type: 'error',
    heading: 'Invalid Status',
    message: 'Cleanup can only be triggered for files with PROCESSING status',
  } as NotificationMetadata,
} as const;

/**
 * Input Validation Notifications
 */
export const VALIDATION_NOTIFICATIONS = {
  INPUT_REQUIRED: {
    type: 'warning',
    heading: 'Input Required',
    message: 'Please enter SKU values to search!',
  } as NotificationMetadata,
  INVALID_INPUT: {
    type: 'error',
    heading: 'Invalid Input',
    message: 'Please enter valid SKU values separated by commas (e.g., 001, 002, 003)',
  } as NotificationMetadata,
  NO_VALID_SKUS: {
    type: 'error',
    heading: 'No Valid SKUs',
    message: 'No valid SKUs found. Please enter numeric SKU values.',
  } as NotificationMetadata,
} as const;

