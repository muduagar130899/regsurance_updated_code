# Subscription Logic - Business Rules & Flow

## Overview
This document outlines the subscription/contract expiry system that manages access control for suppliers and end users based on subscription dates. The system ensures that users can only access the platform when their subscription is active and within the valid date range.

## Core Business Rules

### Subscription Date Management

#### Supplier Subscription
- **Who Sets It**: Administrators set subscription start and end dates when creating or updating suppliers
- **Purpose**: Defines the contract period for the supplier organization
- **Validation**: End date must be equal to or after start date
- **Flexibility**: Dates can be set in the past (for existing contracts) or future (for upcoming contracts)

#### End User Subscription
- **Who Sets It**: Suppliers set subscription start and end dates when creating end users
- **Purpose**: Defines the access period for individual end users within the supplier's contract
- **Constraints**: 
  - Start date cannot be before the current date or supplier's start date (whichever is later)
  - End date cannot be after the supplier's end date
  - End date must be equal to or after start date
- **Rationale**: End users cannot have access beyond their supplier's contract period

### Access Control Logic

#### Three-Layer Validation
Every user access attempt goes through three sequential checks:

1. **User Existence Check**
   - Verifies the user account exists in the system
   - If user doesn't exist, access is denied

2. **Account Status Check**
   - Verifies the user account is active (status = active)
   - If account is inactive, access is denied with message: "Your account is inactive. Please contact admin."

3. **Subscription Validity Check**
   - Checks if current date is within subscription period
   - If subscription has not started yet: "Your subscription has not started yet."
   - If subscription has expired: "Your contract date is expired. Please contact admin."
   - If no subscription dates are set: User has unlimited access (backward compatibility)

#### Where Validation Occurs

**Login Flow**
- Validation happens during OTP send and OTP verification
- Users with expired subscriptions cannot receive OTP or complete login
- Clear error messages guide users to contact administrators

**Protected Routes**
- Middleware validates subscription on every API request
- Prevents access even if user is already logged in but subscription expires mid-session
- Real-time protection ensures expired users cannot perform any actions

**Data Upload**
- Subscription validation occurs before allowing file uploads
- Prevents data processing for expired subscriptions
- Ensures only active subscribers can upload and process data

## Business Flow

### Admin Creates Supplier

1. Admin navigates to supplier creation form
2. Admin enters supplier details (name, email, status)
3. Admin sets subscription start date and end date
4. System validates:
   - End date >= Start date
   - Dates are in valid format
5. Supplier account is created with subscription dates
6. Supplier receives account creation email

**Business Impact**: Supplier's contract period is established, defining when they can access the platform.

### Supplier Creates End User

1. Supplier navigates to end user creation form
2. System fetches supplier's subscription dates
3. Supplier enters end user details (name, email, status)
4. Supplier sets subscription start and end dates for end user
5. System validates:
   - End user start date >= max(current date, supplier start date)
   - End user end date <= supplier end date
   - End date >= start date
6. If validation fails, clear error message explains the constraint
7. End user account is created with subscription dates
8. End user receives account creation email

**Business Impact**: End users can only be created within the supplier's contract period, ensuring no access beyond supplier's subscription.

### User Login Attempt

1. User enters email and requests OTP
2. System checks:
   - User exists
   - Account is active
   - Subscription is valid (if dates are set)
3. If any check fails, appropriate error message is shown
4. If all checks pass, OTP is sent
5. User enters OTP
6. System repeats all three checks during OTP verification
7. If valid, user is logged in and redirected to dashboard

**Business Impact**: Expired or inactive users are immediately blocked from accessing the platform.

### User Accesses Protected Route

1. User makes API request to protected endpoint
2. Authentication middleware verifies user is logged in
3. Subscription validation middleware checks:
   - User account status
   - Subscription validity
4. If subscription expired since last check, access is denied
5. If valid, request proceeds to route handler

**Business Impact**: Real-time protection ensures users cannot continue using the platform if their subscription expires during their session.

### Supplier Updates Subscription Dates

1. Admin updates supplier's subscription dates
2. System validates new dates
3. Supplier's subscription is updated
4. Cache is invalidated to reflect changes immediately
5. Changes take effect immediately for all access control checks

**Business Impact**: Contract extensions or reductions are immediately reflected in access control.

**Note**: See Risk Assessment section for discussion points on handling end users when supplier dates are updated.

## Performance Optimization

### Caching Strategy

**Purpose**: Reduce database queries for frequently accessed user status data

**Implementation**:
- In-memory cache stores user status and subscription dates
- Cache TTL: 5 minutes (balances performance with data freshness)
- Cache key: User ID
- Cache invalidation: Automatic on user updates, manual cleanup every 10 minutes

**Benefits**:
- Reduces database load for high-traffic scenarios
- Faster response times for protected route validation
- Maintains data accuracy with reasonable refresh interval

**Cache Behavior**:
- First request: Fetches from database, stores in cache
- Subsequent requests: Serves from cache if within TTL
- After TTL expires: Fetches fresh data from database
- On user update: Cache is immediately invalidated for that user

## Error Messages & User Experience

### Login Errors

**Account Inactive**
- Message: "Your account is inactive. Please contact admin."
- Action: User must contact administrator to activate account

**Subscription Expired**
- Message: "Your contract date is expired. Please contact admin."
- Action: User must contact administrator to renew subscription

**Subscription Not Started**
- Message: "Your subscription has not started yet."
- Action: User must wait until subscription start date

### Form Validation Errors

**Date Range Errors**
- "Subscription end date must be after or equal to start date"
- "End user start date cannot be before [date]"
- "End user end date cannot be after [date]"

**Missing Date Errors**
- "Both subscription start date and end date must be provided together"

## Edge Cases & Business Rules

### Backward Compatibility
- Users without subscription dates have unlimited access
- Existing users continue to work until subscription dates are set
- No breaking changes for existing functionality

### Date Comparisons
- All date comparisons use start of day (00:00:00) for consistency
- Prevents time-of-day issues in validation
- Ensures consistent behavior across timezones

### Supplier Date Updates
- When supplier's subscription dates are updated, changes take effect immediately
- Cache is invalidated to ensure real-time enforcement
- End users continue to be constrained by supplier's dates

### Real-Time Expiry
- If subscription expires while user is logged in, next API request will be blocked
- User must log out and cannot log back in until subscription is renewed
- Prevents continued access after contract expiration

## Integration Points

### Authentication System
- Subscription checks integrated into login flow
- OTP send and verification both validate subscription
- Session management respects subscription status

### Route Protection
- All protected routes use subscription validation middleware
- Upload routes, data routes, analytics routes all protected
- Health check and auth routes excluded (no subscription check needed)

### User Management
- Supplier creation/update includes subscription date management
- End user creation includes subscription date management with constraints
- User status updates invalidate cache immediately

## Business Value

### Access Control
- Ensures only active subscribers can access the platform
- Prevents unauthorized access after contract expiration
- Real-time enforcement of subscription terms

### Contract Management
- Clear visibility of subscription periods
- Easy contract renewal through date updates
- Automatic access control based on contract dates

### Compliance
- Enforces subscription terms automatically
- Prevents access beyond contract period
- Maintains audit trail of subscription changes

### User Experience
- Clear error messages guide users
- Immediate feedback on subscription status
- No confusion about access restrictions

## Risk Assessment & Discussion Points

### Supplier Subscription Date Updates

#### Risk: End User Access Beyond Supplier Contract
**Scenario**: When a supplier's subscription end date is reduced, end users with subscription end dates beyond the new supplier end date are not automatically updated.

**Impact**: 
- End users may retain access beyond the supplier's contract period
- Violates business rule that end users cannot have access beyond supplier's subscription
- Potential security and compliance risk

**Current Behavior**: 
- System does not automatically adjust end user dates when supplier dates are reduced
- Manual review and update required for affected end users
- Prevents accidental access revocation but requires administrative oversight

**Discussion Points**:
- Should the system automatically truncate end user end dates to match reduced supplier end date?
- Should the system prevent supplier end date reduction if end users have dates beyond new end date?
- Should the system notify administrators when supplier date changes affect end users?
- What is the preferred workflow for handling date conflicts?

#### Risk: Supplier Start Date Changes
**Scenario**: When a supplier's subscription start date is moved forward (later date), end users with start dates before the new supplier start date may be affected.

**Impact**:
- End users may have start dates before their supplier's contract begins
- End users could potentially access the system before supplier contract is active
- Violates business rule that end user start date must be >= supplier start date

**Current Behavior**:
- System validates end user dates during creation and update
- Existing end users are not automatically validated when supplier dates change
- Manual review required to ensure compliance

**Discussion Points**:
- Should the system automatically adjust end user start dates when supplier start date is moved forward?
- Should the system validate all existing end users when supplier dates are updated?
- Should the system prevent supplier start date changes that would invalidate existing end users?

#### Risk: Concurrent Session Access After Expiry
**Scenario**: A user's subscription expires while they have an active session. The middleware will block their next API request, but they may have already loaded data in their browser.

**Impact**:
- User may see cached data in browser after subscription expires
- User cannot perform new actions but may view previously loaded data
- Potential confusion about access status

**Current Behavior**:
- Middleware blocks all API requests immediately upon expiry
- Frontend may still display cached data until page refresh
- User cannot perform any new operations

**Discussion Points**:
- Should the frontend periodically check subscription status and log out expired users?
- Should the system implement a "grace period" for active sessions?
- How should we handle users who are in the middle of a data upload when subscription expires?

#### Risk: Cache Invalidation Timing
**Scenario**: User subscription is updated, but cache still contains old data for a short period (up to 5 minutes).

**Impact**:
- User may be incorrectly allowed or denied access during cache TTL period
- Updates may not be immediately reflected in access control

**Current Behavior**:
- Cache is invalidated immediately on user updates
- Cache TTL is 5 minutes for performance optimization
- First request after update fetches fresh data

**Discussion Points**:
- Is 5-minute cache TTL acceptable for subscription changes?
- Should we implement immediate cache invalidation on all subscription updates?
- Should we reduce cache TTL for subscription-related data?

#### Risk: Date Timezone Handling
**Scenario**: Subscription dates are stored and compared, but timezone differences could cause validation issues.

**Impact**:
- User in different timezone may experience different access windows
- Date comparisons may be inconsistent across timezones

**Current Behavior**:
- All dates stored in UTC
- Date comparisons use start of day (00:00:00) for consistency
- Frontend displays dates in user's local timezone

**Discussion Points**:
- Should subscription expiry be based on UTC or user's local timezone?
- How should we handle date boundaries across timezones?
- Should we display subscription status warnings before expiry?

#### Risk: Bulk End User Updates
**Scenario**: Supplier has many end users, and supplier subscription dates are updated. Manual update of all affected end users is time-consuming.

**Impact**:
- Administrative overhead when managing large numbers of end users
- Risk of missing some end users during manual updates
- Inconsistent subscription dates across end users

**Current Behavior**:
- Each end user must be updated individually
- No bulk update mechanism for subscription dates
- Manual process required

**Discussion Points**:
- Should we implement bulk update functionality for end user subscription dates?
- Should we provide a report of affected end users when supplier dates change?
- Should we implement automated date adjustment with admin approval workflow?

#### Risk: Subscription Renewal Workflow
**Scenario**: Supplier subscription expires, and renewal process takes time. During this period, all end users lose access.

**Impact**:
- Business disruption during contract renewal negotiations
- End users cannot access system even if renewal is in progress
- No grace period for administrative processing

**Current Behavior**:
- Access is immediately revoked upon expiry
- No grace period or renewal workflow
- Manual date update required to restore access

**Discussion Points**:
- Should we implement a grace period for subscription renewals?
- Should we have a "pending renewal" status that allows limited access?
- How should we handle subscription renewals that extend beyond original end date?

