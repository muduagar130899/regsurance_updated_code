/**
 * Centralized error messages for consistent error handling across backend and frontend
 * These messages are used in middleware, routes, and frontend error displays
 */

import { NOTIFICATION_TYPE, type NotificationMetadata } from './notificationTypes';

export const ERROR_MESSAGES = {
  // Authentication errors
  USER_NOT_AUTHENTICATED: "Please log in to access this resource",
  USER_NOT_FOUND: "User not found",
  USER_UNAVAILABLE: "User unavailable. Please contact administrator to create an account.",
  
  // Account status errors
  ACCOUNT_INACTIVE_DEFAULT: "Your account is inactive. Please contact admin.",
  ACCOUNT_INACTIVE_SUPPLIER: "Your account is inactive. Please contact the administrator.",
  ACCOUNT_INACTIVE_VIEWER: "Your account is inactive. Please contact your supplier.",
  ACCOUNT_INACTIVE_GENERIC: "Your account is inactive. Please contact your administrator or supplier.",
  
  // Subscription errors
  SUBSCRIPTION_EXPIRED: "Your contract date is expired. Please contact admin.",
  SUBSCRIPTION_NOT_STARTED: "Your subscription has not started yet.",
  
  // OTP errors
  INVALID_OTP: "Invalid OTP",
  OTP_EXPIRED: "OTP has expired",
  EMAIL_REQUIRED: "Email is required",
  EMAIL_AND_OTP_REQUIRED: "Email and OTP are required",
  
  // General errors
  INTERNAL_SERVER_ERROR: "Internal server error while validating user status",
  ERROR_LOGGING_IN: "Error logging in",
  ERROR_SENDING_OTP: "Error sending OTP",
  ERROR_VERIFYING_OTP: "Error verifying OTP",
  ERROR_LOGGING_OUT: "Error logging out",
} as const;

/**
 * Error titles/headings for frontend notifications
 */
export const ERROR_TITLES = {
  ACCESS_DENIED: "Access Denied",
  AUTHENTICATION_ERROR: "Authentication Error",
  SEARCH_ERROR: "Search Error",
  LOGIN_ERROR: "Login Error",
  OTP_ERROR: "OTP Error",
  GENERAL_ERROR: "Error",
} as const;

/**
 * Get account inactive message based on user role
 * @param role - User role (SUPPLIER, VIEWER, etc.)
 * @returns Appropriate inactive account message
 */
export const getAccountInactiveMessage = (role: string | null): string => {
  if (role === "SUPPLIER") {
    return ERROR_MESSAGES.ACCOUNT_INACTIVE_SUPPLIER;
  }
  if (role === "VIEWER") {
    return ERROR_MESSAGES.ACCOUNT_INACTIVE_VIEWER;
  }
  return ERROR_MESSAGES.ACCOUNT_INACTIVE_GENERIC;
};

/**
 * Get notification metadata for account inactive error
 * @param role - User role (SUPPLIER, VIEWER, etc.)
 * @returns Notification metadata with type, heading, and message
 */
export const getAccountInactiveNotification = (role: string | null): NotificationMetadata => {
  return {
    type: NOTIFICATION_TYPE.ERROR,
    heading: ERROR_TITLES.ACCESS_DENIED,
    message: getAccountInactiveMessage(role),
  };
};

/**
 * Get notification metadata for subscription expired error
 */
export const getSubscriptionExpiredNotification = (): NotificationMetadata => {
  return {
    type: NOTIFICATION_TYPE.ERROR,
    heading: ERROR_TITLES.ACCESS_DENIED,
    message: ERROR_MESSAGES.SUBSCRIPTION_EXPIRED,
  };
};

/**
 * Get notification metadata for subscription not started error
 */
export const getSubscriptionNotStartedNotification = (): NotificationMetadata => {
  return {
    type: NOTIFICATION_TYPE.ERROR,
    heading: ERROR_TITLES.ACCESS_DENIED,
    message: ERROR_MESSAGES.SUBSCRIPTION_NOT_STARTED,
  };
};

/**
 * Get notification metadata for user not authenticated error
 */
export const getUserNotAuthenticatedNotification = (): NotificationMetadata => {
  return {
    type: NOTIFICATION_TYPE.ERROR,
    heading: ERROR_TITLES.AUTHENTICATION_ERROR,
    message: ERROR_MESSAGES.USER_NOT_AUTHENTICATED,
  };
};

/**
 * Get notification metadata for user not found error
 */
export const getUserNotFoundNotification = (): NotificationMetadata => {
  return {
    type: NOTIFICATION_TYPE.ERROR,
    heading: ERROR_TITLES.GENERAL_ERROR,
    message: ERROR_MESSAGES.USER_NOT_FOUND,
  };
};

/**
 * Get notification metadata for internal server error
 */
export const getInternalServerErrorNotification = (): NotificationMetadata => {
  return {
    type: NOTIFICATION_TYPE.ERROR,
    heading: ERROR_TITLES.GENERAL_ERROR,
    message: ERROR_MESSAGES.INTERNAL_SERVER_ERROR,
  };
};

/**
 * Get notification metadata for OTP send success
 */
export const getOTPSentSuccessNotification = (otp?: string): NotificationMetadata => {
  let message = "OTP sent successfully to your email";
  if (otp) {
    message = `${message}. Your OTP is: ${otp}`;
  }
  return {
    type: NOTIFICATION_TYPE.SUCCESS,
    heading: "OTP Sent",
    message,
  };
};

/**
 * Get notification metadata for OTP verification success
 */
export const getOTPVerifiedSuccessNotification = (): NotificationMetadata => {
  return {
    type: NOTIFICATION_TYPE.SUCCESS,
    heading: "Login Successful",
    message: "OTP verified successfully",
  };
};

/**
 * Get notification metadata for invalid OTP error
 */
export const getInvalidOTPNotification = (): NotificationMetadata => {
  return {
    type: NOTIFICATION_TYPE.ERROR,
    heading: ERROR_TITLES.OTP_ERROR,
    message: ERROR_MESSAGES.INVALID_OTP,
  };
};

/**
 * Get notification metadata for expired OTP error
 */
export const getExpiredOTPNotification = (): NotificationMetadata => {
  return {
    type: NOTIFICATION_TYPE.ERROR,
    heading: ERROR_TITLES.OTP_ERROR,
    message: ERROR_MESSAGES.OTP_EXPIRED,
  };
};

/**
 * Get notification metadata for email required error
 */
export const getEmailRequiredNotification = (): NotificationMetadata => {
  return {
    type: NOTIFICATION_TYPE.ERROR,
    heading: ERROR_TITLES.OTP_ERROR,
    message: ERROR_MESSAGES.EMAIL_REQUIRED,
  };
};

/**
 * Get notification metadata for email and OTP required error
 */
export const getEmailAndOTPRequiredNotification = (): NotificationMetadata => {
  return {
    type: NOTIFICATION_TYPE.ERROR,
    heading: ERROR_TITLES.OTP_ERROR,
    message: ERROR_MESSAGES.EMAIL_AND_OTP_REQUIRED,
  };
};

/**
 * Get notification metadata for user unavailable error
 */
export const getUserUnavailableNotification = (): NotificationMetadata => {
  return {
    type: NOTIFICATION_TYPE.ERROR,
    heading: ERROR_TITLES.AUTHENTICATION_ERROR,
    message: ERROR_MESSAGES.USER_UNAVAILABLE,
  };
};

/**
 * Get notification metadata for error sending OTP
 */
export const getErrorSendingOTPNotification = (): NotificationMetadata => {
  return {
    type: NOTIFICATION_TYPE.ERROR,
    heading: ERROR_TITLES.OTP_ERROR,
    message: ERROR_MESSAGES.ERROR_SENDING_OTP,
  };
};

/**
 * Get notification metadata for error verifying OTP
 */
export const getErrorVerifyingOTPNotification = (): NotificationMetadata => {
  return {
    type: NOTIFICATION_TYPE.ERROR,
    heading: ERROR_TITLES.OTP_ERROR,
    message: ERROR_MESSAGES.ERROR_VERIFYING_OTP,
  };
};

/**
 * Get notification metadata for error logging in
 */
export const getErrorLoggingInNotification = (): NotificationMetadata => {
  return {
    type: NOTIFICATION_TYPE.ERROR,
    heading: ERROR_TITLES.LOGIN_ERROR,
    message: ERROR_MESSAGES.ERROR_LOGGING_IN,
  };
};

/**
 * Get notification metadata for error logging out
 */
export const getErrorLoggingOutNotification = (): NotificationMetadata => {
  return {
    type: NOTIFICATION_TYPE.ERROR,
    heading: ERROR_TITLES.GENERAL_ERROR,
    message: ERROR_MESSAGES.ERROR_LOGGING_OUT,
  };
};
