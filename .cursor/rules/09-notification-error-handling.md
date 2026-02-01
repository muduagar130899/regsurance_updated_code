# Notification & Error Handling System

## Overview

This document describes the centralized notification and error handling system implemented across the RegSurance application. The system ensures consistent user feedback and error messaging from backend to frontend.

## Architecture Principles

### Backend-Driven Notifications
- **Single Source of Truth**: All notification metadata (type, heading, message) comes from the backend
- **No Frontend Extraction**: Frontend should NOT perform extraction or status code comparisons
- **Direct Pass-Through**: Frontend passes raw backend response directly to notification component
- **Generic Fallback**: Only use generic fallback if backend provides no notification metadata

### Centralized Error Messages
- **Backend Constants**: All error messages defined in `common-library/constants/errorMessages.ts`
- **Helper Functions**: Notification metadata generators in `common-library/constants/errorMessages.ts`
- **Response Helpers**: Standardized response formatting in `common-library/helpers/responseHelpers.ts`
- **Frontend Constants**: Frontend notification messages in `frontend/src/constants/notifications.ts`

## Backend Implementation

### Error Message Constants

**Location**: `common-library/constants/errorMessages.ts`

```typescript
// Error message constants
export const ERROR_MESSAGES = {
  ACCOUNT_INACTIVE_DEFAULT: "Your account is inactive. Please contact admin.",
  ACCOUNT_INACTIVE_SUPPLIER: "Your account is inactive. Please contact your supplier.",
  // ... more error messages
};

// Error title constants
export const ERROR_TITLES = {
  ACCESS_DENIED: "Access Denied",
  AUTHENTICATION_ERROR: "Authentication Error",
  // ... more titles
};
```

### Notification Metadata Helpers

**Location**: `common-library/constants/errorMessages.ts`

```typescript
import type { NotificationMetadata } from './notificationTypes';

// Helper functions return NotificationMetadata objects
export const getAccountInactiveNotification = (role: string | null): NotificationMetadata => {
  return {
    type: NOTIFICATION_TYPE.ERROR,
    heading: ERROR_TITLES.ACCESS_DENIED,
    message: getAccountInactiveMessage(role),
  };
};

// More helpers:
// - getUserNotAuthenticatedNotification()
// - getUserNotFoundNotification()
// - getSubscriptionExpiredNotification()
// - getSubscriptionNotStartedNotification()
// - getEmailRequiredNotification()
// - getInvalidOTPNotification()
// - getExpiredOTPNotification()
// - getOTPSentSuccessNotification()
// - getOTPVerifiedSuccessNotification()
// - getErrorSendingOTPNotification()
// - getErrorVerifyingOTPNotification()
// - getErrorLoggingInNotification()
// - getErrorLoggingOutNotification()
```

### Response Helpers

**Location**: `common-library/helpers/responseHelpers.ts`

```typescript
import { NotificationMetadata } from '../constants/notificationTypes';

export interface BackendResponse {
  success: boolean;
  message?: string;
  error?: string;
  data?: unknown;
  timestamp: string;
  notification?: NotificationMetadata;
  statusCode?: number;
}

// Create error response with notification metadata
export const createErrorResponse = (
  notification: NotificationMetadata,
  statusCode: number,
  data?: unknown
): BackendResponse => {
  return {
    success: false,
    notification,
    statusCode,
    timestamp: new Date().toISOString(),
    data,
  };
};

// Create success response with optional notification
export const createSuccessResponse = (
  notification: NotificationMetadata | null,
  data?: unknown
): BackendResponse => {
  const response: BackendResponse = {
    success: true,
    timestamp: new Date().toISOString(),
    data,
  };
  if (notification) {
    response.notification = notification;
  }
  return response;
};
```

### Backend Usage Pattern

**Middleware Example**: `backend/middleware/checkUserStatus.js`

```javascript
import { createErrorResponse, getAccountInactiveNotification } from 'common-library';

// Check user status
if (user.status !== 'active') {
  return res.status(403).json(
    createErrorResponse(
      getAccountInactiveNotification(user.userRole?.role || null),
      403
    )
  );
}
```

**Route Handler Example**: `backend/routes/auth.js`

```javascript
import { createErrorResponse, createSuccessResponse } from 'common-library';
import { 
  getEmailRequiredNotification,
  getOTPSentSuccessNotification,
  getOTPVerifiedSuccessNotification,
  getInvalidOTPNotification
} from 'common-library';

// Send OTP
if (!email) {
  return res.status(400).json(
    createErrorResponse(getEmailRequiredNotification(), 400)
  );
}

// Success response
res.json(
  createSuccessResponse(
    getOTPSentSuccessNotification(),
    { message: "OTP sent successfully" }
  )
);
```

## Frontend Implementation

### Notification Constants

**Location**: `frontend/src/constants/notifications.ts`

```typescript
export interface NotificationMetadata {
  type: 'success' | 'error' | 'warning' | 'info';
  heading: string;
  message: string;
}

// Organized by category
export const SEARCH_NOTIFICATIONS = {
  SEARCH_SUCCESSFUL: (count: number): NotificationMetadata => ({
    type: 'success',
    heading: 'Search Successful',
    message: `Found ${count} matching record${count > 1 ? 's' : ''}`,
  }),
  NO_RESULTS: (message?: string): NotificationMetadata => ({
    type: 'info',
    heading: 'No Results',
    message: message || 'No records found for this search term.',
  }),
  // ... more notifications
};

export const DOWNLOAD_NOTIFICATIONS = { /* ... */ };
export const UPLOAD_NOTIFICATIONS = { /* ... */ };
export const USER_NOTIFICATIONS = { /* ... */ };
export const AUTH_NOTIFICATIONS = { /* ... */ };
// ... more categories
```

### Notification Component

**Location**: `frontend/src/components/Notification/index.tsx`

**Key Features**:
- Single `show()` method accepts raw backend response
- Handles extraction internally (no frontend extraction logic)
- Supports both new format (with `notification` object) and legacy format
- Provides sensible fallbacks for unexpected formats

```typescript
interface NotificationContextType {
  show: (responseData: unknown) => void;
}

const showFromResponse = (responseData: unknown) => {
  if (!responseData || typeof responseData !== 'object') {
    showNotification('error', 'Oops', 'Something went wrong!');
    return;
  }

  const res = responseData as BackendResponseWithNotification;

  // New format: notification object exists
  if (res.notification && typeof res.notification === 'object') {
    const notification = res.notification as NotificationMetadata;
    if (notification.type && notification.heading && notification.message) {
      showNotification(
        notification.type,
        notification.heading,
        notification.message
      );
      return;
    }
  }

  // Legacy format: check for message/error fields and infer notification
  if (res.success === false) {
    const message = res.message || res.error || 'Something went wrong!';
    const heading = 'Oops';
    let type: NotificationMetadata['type'] = 'error';
    
    if (res.statusCode === 401) {
      type = 'error';
    } else if (res.statusCode === 403) {
      type = 'error';
    } else if (res.statusCode === 404) {
      type = 'warning';
    }

    showNotification(type, heading, message);
    return;
  }

  // Fallback for unexpected format
  showNotification('error', 'Oops', 'Something went wrong!');
};
```

### Frontend Usage Pattern

**Hook Usage**:

```typescript
import { useNotification } from "../../components";
import { DOWNLOAD_NOTIFICATIONS } from "../../constants/notifications";

const MyComponent = () => {
  const { show } = useNotification(); // Only show() method, no error/success/warning/info

  const handleDownload = async () => {
    try {
      // ... download logic
      show(DOWNLOAD_NOTIFICATIONS.DOWNLOAD_COMPLETE);
    } catch (err) {
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosError = err as { response?: { data?: unknown } };
        show(axiosError.response?.data); // Pass raw backend response
      } else {
        show(null); // Generic fallback
      }
    }
  };
};
```

**API Call Pattern**:

```typescript
try {
  const response = await axiosInstance.post('/api/endpoint', data);
  
  if (response.data.success) {
    show(response.data); // Backend provides notification metadata
  } else {
    show(response.data); // Backend provides error notification metadata
  }
} catch (err) {
  if (err && typeof err === 'object' && 'response' in err) {
    const axiosError = err as { response?: { data?: unknown } };
    show(axiosError.response?.data); // Pass raw backend response
  } else {
    show(null); // Generic fallback
  }
}
```

## Rules & Best Practices

### Backend Rules

1. **Always Use Helper Functions**: Never hardcode error messages or notification metadata
   ```javascript
   // ✅ GOOD
   return res.status(403).json(
     createErrorResponse(getAccountInactiveNotification(role), 403)
   );

   // ❌ BAD
   return res.status(403).json({
     success: false,
     message: "Your account is inactive",
   });
   ```

2. **Use createErrorResponse for Errors**: Always include notification metadata in error responses
   ```javascript
   // ✅ GOOD
   return res.status(400).json(
     createErrorResponse(getEmailRequiredNotification(), 400)
   );
   ```

3. **Use createSuccessResponse for Success**: Include notification metadata when appropriate
   ```javascript
   // ✅ GOOD
   res.json(
     createSuccessResponse(getOTPVerifiedSuccessNotification(), { user })
   );
   ```

4. **Import from common-library**: Always import error messages and helpers from common-library
   ```javascript
   import { 
     createErrorResponse, 
     createSuccessResponse,
     getAccountInactiveNotification 
   } from 'common-library';
   ```

### Frontend Rules

1. **Only Use show() Method**: Never use error(), success(), warning(), or info() methods
   ```typescript
   // ✅ GOOD
   const { show } = useNotification();
   show(DOWNLOAD_NOTIFICATIONS.DOWNLOAD_COMPLETE);

   // ❌ BAD
   const { success, error } = useNotification();
   success("Download Complete", "File downloaded successfully");
   ```

2. **Pass Raw Backend Response**: Don't extract or transform backend responses
   ```typescript
   // ✅ GOOD
   show(axiosError.response?.data); // Pass raw response

   // ❌ BAD
   const message = axiosError.response?.data?.message || "Error";
   const heading = axiosError.response?.status === 403 ? "Access Denied" : "Error";
   show({ type: 'error', heading, message }); // Don't extract
   ```

3. **Use Constants for Frontend-Only Notifications**: For notifications not from backend (e.g., validation errors)
   ```typescript
   // ✅ GOOD
   import { VALIDATION_NOTIFICATIONS } from "../../constants/notifications";
   show(VALIDATION_NOTIFICATIONS.INPUT_REQUIRED);

   // ❌ BAD
   show({ type: 'warning', heading: 'Input Required', message: 'Please enter values' });
   ```

4. **Handle API Errors Properly**: Always check for response data in catch blocks
   ```typescript
   // ✅ GOOD
   catch (err) {
     if (err && typeof err === 'object' && 'response' in err) {
       const axiosError = err as { response?: { data?: unknown } };
       show(axiosError.response?.data);
     } else {
       show(null); // Generic fallback
     }
   }
   ```

### Notification Component Rules

1. **No Extraction Logic in Components**: All extraction happens in NotificationProvider
2. **Backward Compatibility**: Support both new format (with `notification` object) and legacy format
3. **Sensible Fallbacks**: Provide generic fallback for unexpected formats
4. **Type Safety**: Use TypeScript interfaces for notification metadata

## Migration Checklist

When updating existing code to use the new notification system:

- [ ] Remove `error`, `success`, `warning`, `info` from `useNotification()` destructuring
- [ ] Import notification constants from `frontend/src/constants/notifications`
- [ ] Replace all `error()`, `success()`, `warning()`, `info()` calls with `show()`
- [ ] For backend responses, pass raw response data directly to `show()`
- [ ] For frontend-only notifications, use constants from `notifications.ts`
- [ ] Update backend routes to use `createErrorResponse()` and `createSuccessResponse()`
- [ ] Update backend middleware to use notification helper functions
- [ ] Ensure all error messages are defined in `common-library/constants/errorMessages.ts`

## File Locations

### Backend
- `common-library/constants/errorMessages.ts` - Error message constants and notification helpers
- `common-library/constants/notificationTypes.ts` - NotificationMetadata interface and types
- `common-library/helpers/responseHelpers.ts` - Response formatting helpers
- `backend/middleware/checkUserStatus.js` - User status checks with notifications
- `backend/routes/auth.js` - Authentication routes with notifications
- `backend/routes/users.js` - User management routes with notifications

### Frontend
- `frontend/src/constants/notifications.ts` - Frontend notification constants
- `frontend/src/components/Notification/index.tsx` - Notification component and provider
- `frontend/src/components/Notification/useNotification.ts` - Notification hook
- All page components using `useNotification()` hook

## Examples

### Complete Backend Error Response
```json
{
  "success": false,
  "notification": {
    "type": "error",
    "heading": "Access Denied",
    "message": "Your account is inactive. Please contact your supplier."
  },
  "statusCode": 403,
  "timestamp": "2025-12-05T07:44:47.132Z"
}
```

### Complete Frontend Notification Call
```typescript
// Backend response handling
try {
  const response = await axiosInstance.post('/api/data/filterItem', data);
  show(response.data); // Backend provides notification metadata
} catch (err) {
  if (err && typeof err === 'object' && 'response' in err) {
    const axiosError = err as { response?: { data?: unknown } };
    show(axiosError.response?.data); // Backend provides error notification
  }
}

// Frontend-only notification
if (!selectedColumns.length) {
  show(DOWNLOAD_NOTIFICATIONS.NO_SELECTION);
}
```

## Benefits

1. **Consistency**: All notifications follow the same structure and format
2. **Maintainability**: Single source of truth for error messages
3. **Type Safety**: TypeScript interfaces ensure correct notification structure
4. **Backend Control**: Backend controls all user-facing messages
5. **Simplified Frontend**: Frontend only needs to pass responses to `show()`
6. **Backward Compatibility**: Supports legacy response formats
7. **Centralized Updates**: Update messages in one place, affects entire application

