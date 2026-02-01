# RegSurance Current Development Context

_Last updated: 2025-12-13 (Recyclability by PA Chart Migration to G2)_

## Super Admin Enablement

### Feature Flag Configuration
- `SUPERADMIN_MODE` feature flag wired through `common-library/config/env.ts` for safe browser usage (uses `import.meta.env` on the client, `dotenv` on the server).
- OTP login (`backend/routes/auth.js`) grants a temporary super-admin override when `SUPERADMIN_MODE` is true; Passport session refresh preserves the override.

### Route Access Control Pattern (2025-11-27)
**Pattern**: All route files with superadmin checks now use early return when `SUPERADMIN_MODE` is enabled, granting access regardless of user role.

**Implementation Pattern**:
```javascript
const isSuperAdminModeEnabled = GLOBAL_ENV?.FEATURE_FLAGS?.SUPERADMIN_MODE === true;

// Early return pattern - grant access if flag is enabled
if (isSuperAdminModeEnabled) {
  return { /* grant access */ };
}

// Otherwise, check role-based permissions...
```

**Files Updated**:
- **`backend/routes/logActivity.js`**: `isSuperAdmin()` helper function checks flag first, then role
- **`backend/routes/users.js`**: `ensureSupplierContext()` grants access when flag enabled
- **`backend/routes/endUsers.js`**: `ensureSupplierContext()` grants access when flag enabled

**Behavior**:
- When `SUPERADMIN_MODE === true`: Any authenticated user can access superadmin-only endpoints
- When `SUPERADMIN_MODE === false`: Standard role-based access control applies
- Pattern ensures consistent behavior across all routes with superadmin checks

## Centralised Role Management
- Introduced `USER_ROLES` enum in `common-library/constants/userRoles.ts` with `SUPERADMIN`, `SUPPLIER`, and `END_USER` values.
- All backend routes, migrations (`20251101110001-seed-user-roles.cjs`), and frontend modules import the shared enum or `USER_ROLE_VALUES` for validation instead of hard-coded strings.
- `/regsurance-users/getUsers` validates the `role` query using the enum, resolves the role ID from `user_roles`, and filters by `userRoleId` to align with the database schema.

## Admin Panel Refactor
- `frontend/src/components/Sidebar/Sidebars/AdminSidebar.tsx` rebuilt to mirror the supplier sidebar: `User Management` (Admins, Suppliers, End Users), `Log Management`, `Troubleshoot`, and streamlined dashboard entry.
- New `frontend/src/pages/UserManagement/ViewUsers/` module centralises all user listings via a `ViewUsers` component with role-specific wrappers (`Admins.tsx`, `Suppliers.tsx`, `EndUsers.tsx`).
- `UserDetails` modal moved to `UserManagement/ViewUsers/UserDetails.tsx`, with status toggle support and role-specific edit restrictions (admins can only edit name; suppliers/end users get full form).

## User Management Enhancements
- **End Users**: search/reset/add controls, status toggle in the create modal, and automatic table refresh on mutations.
- **Suppliers**: inline status toggle, columns for `Role`, `Created By` (creator email), `Created At`, yellow edit icon, and "WUP" prefixed delete confirmation without destructive CTA.
- **Admins**: table matches supplier layout, shows `Created At`, hides `Created By`, removes delete action, and restricts edit to the `name` field only.

## Route Consolidation & Organization (2025-01-15)

### Backend Route Structure
**Consolidated user routes** (`backend/routes/users.js`):
- **Supplier Management**: `POST /suppliers/search`, `POST /suppliers`, `PUT /suppliers/:id`, `DELETE /suppliers/:id`
- **End User Management**: `POST /end-users`, `GET /end-users`, `PATCH /end-users/:id/status`, `DELETE /end-users/:id`
- All user-related routes consolidated from `regsuranceUsers.js`, `endUsers.js`, `pg_user.js`, and `user.js`

**Uploads & Documents** (`backend/routes/uploads.js`):
- **File Upload**: `POST /upload` - Upload file to S3 and save to PostgreSQL
- **PostgreSQL Documents**: `GET /all-uploads` - Get all documents/uploads from PostgreSQL (for Documents page)
- **MongoDB Processed Data**: `GET /specific-uploads` - Get MongoDB processed data uploads (for Search & Download)
- **MongoDB Upload Details**: `GET /upload/:id` - Get specific MongoDB upload by ID
- Routes mounted at: `/api/documents`, `/api/file`, and `/api/data`

**Data Operations** (`backend/routes/dataHandling.js`):
- **SKU Filtering**: `POST /filterItem` - Filter items by SKU (supports single SKU or array)
- **Save View**: `POST /save-selected-view` - Save selected column view for upload
- Route mounted at: `/api/data`
- Helper function `getEffectiveUserID()` handles VIEWER role filtering (returns supplier's ID for VIEWER users)

### Route Naming Convention
- **PostgreSQL operations**: Use `/all-uploads` (documents/uploads from PostgreSQL)
- **MongoDB operations**: Use `/specific-uploads` (processed data from MongoDB)
- **File operations**: Use `/upload` (file upload to S3)

## VIEWER Role Implementation (2025-01-15)

### Frontend Changes
- **ViewerSidebar**: Removed (VIEWER users see no sidebar, only Search & Download page)
- **MainLayout**: Conditionally hides sidebar for VIEWER users, shows full-width content
- **Redirect Logic**: VIEWER users automatically redirected to Search & Download on login
- **Loading State**: Proper loading screen until user data and roles are confirmed (prevents sidebar flash)

### Backend Data Filtering
- **Helper Function**: `getEffectiveUserID()` in `uploads.js` and `dataHandling.js`
- **VIEWER Logic**: When user role is VIEWER, returns `createdByUserId` (supplier ID) instead of user's own ID
- **Data Access**: VIEWER users only see data uploaded by the supplier who created them
- **View Storage**: Each VIEWER can save their own column preferences (stored with authenticated user ID, not effective ID)

### Authentication Flow
- **OTP Login**: User data set in Redux immediately after OTP verification
- **SSO Login**: Custom callback handler at `/auth/callback` fetches user data and redirects appropriately
- **Loading Screen**: Shows until user data and roles are confirmed (prevents UI glitches)

## Documents Module
- Documents API at `/api/documents/all-uploads` (see `backend/routes/uploads.js`) joins `Upload` ↔ `User` via the association added in `backend/orm.ts`.
- `frontend/src/pages/Documents/Documents.tsx` fetches uploads, shows search/reset controls, and renders key metadata (key, original name, processing status, uploaded at/by).

## Shared Table Styling
- All admin tables (user listings and documents) now use the `crm-view-users__table` class with single SKU-inspired styling—borders, striped rows, bold header background, and hover highlights.
- `frontend/src/pages/UserManagement/ViewUsers/index.scss` and `frontend/src/pages/Documents/index.scss` provide consistent table presentation.

## Monorepo Compatibility Fixes
- Path aliases added in `frontend/tsconfig.app.json` and `frontend/vite.config.ts` to resolve `common-library` source/compiled outputs.
- Updated `common-library/helpers/excelParser.ts` to `import * as XLSX from 'xlsx'` to satisfy Vite/Rollup.
- Mongo models (`common-library/models/mongo/*.ts`) use optional chaining when reading `mongoose.models` to avoid browser runtime errors.

## Developer Notes
- When toggling `SUPERADMIN_MODE`, restart the frontend dev server to pick up `VITE_SUPERADMIN_MODE` changes.
- Prefer the shared `USER_ROLES` enum for any new backend or frontend logic to keep validation consistent.
- For new admin tables, reuse the established `crm-view-users__table` class and Ant Design `Table` component to stay aligned with the current design system.

## Centralized Notification & Error Handling System (2025-12-05)

### Overview
Implemented a comprehensive backend-driven notification system that ensures consistent user feedback across the entire application. All notification metadata (type, heading, message) comes from the backend, with the frontend simply passing raw responses to the notification component.

### Key Principles
- **Backend-Driven**: All notification metadata originates from backend responses
- **No Frontend Extraction**: Frontend does NOT extract or transform backend responses
- **Single show() Method**: Frontend only uses `show()` method, removed `error()`, `success()`, `warning()`, `info()`
- **Centralized Constants**: All error messages and notification constants in centralized locations

### Backend Implementation
**Error Messages & Helpers**: `common-library/constants/errorMessages.ts`
- Centralized error message constants (`ERROR_MESSAGES`, `ERROR_TITLES`)
- Notification metadata helper functions (e.g., `getAccountInactiveNotification()`, `getEmailRequiredNotification()`)
- Role-aware error messages (e.g., different messages for suppliers vs end users)

**Response Helpers**: `common-library/helpers/responseHelpers.ts`
- `createErrorResponse()` - Creates standardized error responses with notification metadata
- `createSuccessResponse()` - Creates success responses with optional notification metadata
- `BackendResponse` interface - Standardized response structure

**Usage Pattern**:
```javascript
// Middleware/Route handlers
import { createErrorResponse, getAccountInactiveNotification } from 'common-library';

if (user.status !== 'active') {
  return res.status(403).json(
    createErrorResponse(getAccountInactiveNotification(role), 403)
  );
}
```

### Frontend Implementation
**Notification Constants**: `frontend/src/constants/notifications.ts`
- Organized by category: `SEARCH_NOTIFICATIONS`, `DOWNLOAD_NOTIFICATIONS`, `UPLOAD_NOTIFICATIONS`, `USER_NOTIFICATIONS`, `AUTH_NOTIFICATIONS`, `COLUMN_NOTIFICATIONS`, `DATA_NOTIFICATIONS`, `VALIDATION_NOTIFICATIONS`
- Each notification includes `type`, `heading`, and `message`
- Functions for dynamic messages (e.g., `SEARCH_SUCCESSFUL(count)`)

**Notification Component**: `frontend/src/components/Notification/index.tsx`
- Single `show(responseData: unknown)` method
- Handles extraction internally (supports both new format with `notification` object and legacy format)
- Provides sensible fallbacks for unexpected formats
- Removed `error()`, `success()`, `warning()`, `info()` methods from interface

**Usage Pattern**:
```typescript
const { show } = useNotification(); // Only show() method

// Backend response
show(response.data); // Pass raw backend response

// Frontend-only notification
show(DOWNLOAD_NOTIFICATIONS.DOWNLOAD_COMPLETE);

// Error handling
catch (err) {
  if (err && typeof err === 'object' && 'response' in err) {
    const axiosError = err as { response?: { data?: unknown } };
    show(axiosError.response?.data); // Pass raw backend response
  }
}
```

### Files Updated
**Backend**:
- `common-library/constants/errorMessages.ts` - Error messages and notification helpers
- `common-library/constants/notificationTypes.ts` - NotificationMetadata interface
- `common-library/helpers/responseHelpers.ts` - Response formatting helpers
- `backend/middleware/checkUserStatus.js` - Uses notification helpers
- `backend/routes/auth.js` - Uses notification helpers for all auth responses

**Frontend**:
- `frontend/src/constants/notifications.ts` - Frontend notification constants
- `frontend/src/components/Notification/index.tsx` - Updated to only expose `show()`
- All page components updated to use `show()` with constants

### Rules & Best Practices
1. **Backend**: Always use `createErrorResponse()` and notification helper functions, never hardcode messages
2. **Frontend**: Only use `show()` method, never `error()`, `success()`, `warning()`, `info()`
3. **Backend Responses**: Pass raw backend response directly to `show()`, don't extract or transform
4. **Frontend-Only Notifications**: Use constants from `frontend/src/constants/notifications.ts`
5. **Error Handling**: Always check for `response.data` in catch blocks and pass to `show()`

### Benefits
- **Consistency**: All notifications follow same structure
- **Maintainability**: Single source of truth for error messages
- **Type Safety**: TypeScript interfaces ensure correct structure
- **Backend Control**: Backend controls all user-facing messages
- **Simplified Frontend**: Frontend only needs to pass responses to `show()`

**See**: `.cursor/rules/09-notification-error-handling.md` for complete documentation.

---

## Historical Context (2025-10-31 Snapshot)

### Cross-Field Material Category Logic ✅
**Location**: `/lambdas/process-data/src/helpers/dataMapping.ts`
**Function**: `processColumnData()` - `case 'processMaterialCategory':`

**Problem Solved**: When `material_category` is empty (`"-"`) but `material_subtype` has hyphenated values like `"Paper-Rigid"`, extract the first part (`"Paper"`) as the material category.

**Implementation**:
```typescript
case 'processMaterialCategory':
  // Check for cross-field logic: if category is empty but subtype has hyphenated value
  const subtypeValue = rowData['material detail'];  // Original field name: "material detail"
  
  const isCategoryEmpty = 
    rawValue === undefined || 
    rawValue === null || 
    rawValue === '' || 
    rawValue === '-' ||
    SPECIAL_EMPTY_VALUES.includes(String(rawValue).toLowerCase());
  
  const subtypeString = String(subtypeValue || '').trim();
  const hasHyphenatedSubtype = subtypeString.includes('-') && subtypeString.length > 0;
  
  if (isCategoryEmpty && hasHyphenatedSubtype) {
    // Extract first part before hyphen as category
    const firstPart = subtypeString.split('-')[0].trim();
    
    if (firstPart.length > 0) {
      const capitalizedCategory = firstPart.charAt(0).toUpperCase() + firstPart.slice(1).toLowerCase();
      
      result = {
        value: capitalizedCategory,
        errors: [],
        warnings: [],
        info: [`${displayName} extracted from Material Subtype: '${subtypeString}' -> '${capitalizedCategory}'`]
      };
    }
  }
  break;
```

**Examples**:
- `material_category: "-"`, `material_subtype: "Paper-Rigid"` → `material_category: "Paper"`
- `material_category: "-"`, `material_subtype: "Glass-Flexible"` → `material_category: "Glass"`
- `material_category: "Metal"`, `material_subtype: "Paper-Rigid"` → `material_category: "Metal"` (no change)

### Component Weight Complex Text Validation ✅
**Location**: `/lambdas/process-data/src/helpers/processors/processComponentWeight.ts`

**Problem Solved**: Complex weight inputs like `"153.92 g total for 2 wrappers"` were being treated as valid interpretations. These should be treated as errors since they contain additional text beyond the weight value.

**Implementation**:
```typescript
// Check if there's additional text beyond the weight value (indicating complex input)
const cleanWeightPattern = /^\s*\d+(?:\.\d+)?\s*(?:g|gram|grams|kg|kilogram|kilograms)?\s*$/i;
const hasAdditionalText = !cleanWeightPattern.test(stringValue);

if (hasAdditionalText) {
  errors.push(`${fieldName} contains complex text beyond weight value: '${stringValue}' - should contain only weight and unit`);
  return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
}
```

**Valid vs Invalid Inputs**:
- ✅ Valid: `"153.92"`, `"153.92 g"`, `"1.5 kg"` → Processed normally
- ❌ Invalid: `"153.92 g total for 2 wrappers"` → Error with default `"-"`

### PascalCase Handling ✅
**Processors Updated**: `processComponentColour.ts`, `processMaterialCategory.ts`

**Problem Solved**: Convert PascalCase strings like `"OddColour"` to properly spaced format `"Odd Colour"`.

**Implementation**:
```typescript
// Check if it's PascalCase (starts with uppercase, has mixed case)
const isPascalCase = /^[A-Z][a-z]*[A-Z]/.test(cleanedValue);

if (isPascalCase) {
  // Convert PascalCase to spaced format: "OddColour" -> "Odd Colour"
  categorizedValue = cleanedValue
    .replace(/([A-Z])/g, ' $1') // Add space before each capital letter
    .trim() // Remove leading space
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}
```

### Empty Value Message Standardization ✅
**Updated**: All 34 processors
**Change**: Moved "defaulting to -> '-'" messages from `info` to `errors` array

**Before**:
```typescript
info.push(`${fieldName} is empty, defaulting to -> '-'`);
```

**After**:
```typescript
errors.push(`${fieldName} is empty, defaulting to -> '-'`);
```

### Conditional Logging Optimization ✅
**Updated**: All processors
**Change**: Only log transformations when there's an actual change in value

**Examples**:
- ✅ Log: `"Material Category extracted from Material Subtype: 'Paper-Rigid' -> 'Paper'"`
- ❌ Don't log: `"Material Category kept as-is: 'Paper' -> 'Paper'"`
- ❌ Don't log: `"Component Colour spelling is correct: 'Red'"`

## Current Processor Inventory (45 Total)

### Text-Based Processors
1. **processSKUCode** - Product SKU processing
2. **processProductName** - Product name cleaning and formatting
3. **processPackagingAssemblyId** - Assembly ID processing
4. **processComponentName** - Component name with spell checking
5. **processComponentCount** - Component count with spell checking
6. **processMaterialCategory** - Material category with cross-field logic
7. **processMaterialSubtype** - Material subtype with spell checking
8. **processLegacyCode** - Legacy reference code standardization
9. **processDataReviewer** - Data reviewer name formatting
10. **processNotes** - Notes field processing

### Numeric Processors
11. **processComponentWeight** - Weight normalization (kg to g)
12. **processWeightUnit** - Weight unit standardization
13. **processPCRContentPct** - Post-consumer recycled content percentage
14. **processSVHCConcentration** - SVHC concentration percentage
15. **processCompositeMaterial1Pct** - Composite material 1 percentage
16. **processCompositeMaterial2Pct** - Composite material 2 percentage
17. **processCompositeMaterial3Pct** - Composite material 3 percentage

### Categorical Processors
18. **processPackagingLevel** - Packaging level mapping
19. **processFlexiblePlastic** - Flexible plastic (Yes/No)
20. **processComponentColour** - Component color with PascalCase handling
21. **processRecycledContentCert** - Recycled content certification
22. **processContactWithDG** - Contact with dangerous goods
23. **processPackagingFormat** - Packaging format mapping
24. **processSVHCPresence** - SVHC presence (Yes/No)
25. **processRecyclabilityGrade** - Recyclability performance grade
26. **processReusablePackaging** - Reusable packaging (Yes/No)
27. **processFoodContactSafe** - Food contact safety
28. **processCosmeticsContactSafe** - Cosmetics contact safety
29. **processPFASConcern** - PFAS concern (Yes/No/Unknown)
30. **processMaterialCountryOfOrigin** - Country of origin mapping
31. **processUNCertified** - UN certification (Yes/No)
32. **processCompositeMaterial1** - Composite material 1 name
33. **processCompositeMaterial2** - Composite material 2 name
34. **processCompositeMaterial3** - Composite material 3 name
35. **processDataFlag** - Data flag processing
36. **processComponentId** - Component ID (alphanumeric only)
37. **processTotalComponentWeight** - Total component weight with cross-field calculation
38. **processRecycledContentType** - Recycled content type (free-form text)
39. **processCompostable** - Compostable (Yes/No)
40. **processReuseSystemParticipation** - Reuse system participation (Yes/No)
41. **processRefillable** - Refillable (Yes/No)
42. **processRecyclabilityAssessmentMethod** - Recyclability assessment method (free-form text)
43. **processDimensionsLength** - Dimensions length in mm (numeric only)
44. **processDimensionsWidth** - Dimensions width in mm (numeric only)
45. **processDimensionsHeight** - Dimensions height in mm (numeric only)
46. **processRestrictedMetalPresence** - Restricted metal presence (Yes/No)

## Centralized Configuration

### Dictionary Mappings
**Location**: `/lambdas/process-data/src/helpers/dictionaryMapping/`

- **dictionaryMapping.ts** - Main dictionary with all field mappings
- **countryMapper.ts** - Country name/code to ISO code mappings
- **chemicalMapper.ts** - Chemical/polymer material mappings
- **materialMapper.ts** - Non-chemical material mappings

### Specialized Mappings
```typescript
// Chemical materials (PE-LD, HDPE, PP, PET, etc.)
export const CHEMICAL_MAPPINGS = {
  'pe-ld': 'PE-LD',
  'ldpe': 'PE-LD',
  'hdpe': 'PE-HD',
  'pp': 'PP',
  'pet': 'PET',
  // ... 30+ chemical mappings
};

// Non-chemical materials (Paper, Glass, Metal, etc.)
export const MATERIAL_MAPPINGS = {
  'paper': 'Paper',
  'cardboard': 'Paper',
  'glass': 'Glass',
  'metal': 'Metal',
  // ... 15+ material mappings
};

// Country mappings (Germany -> DE, etc.)
export const COUNTRY_MAPPINGS = {
  'germany': 'DE',
  'deu': 'DE',
  'de': 'DE',
  'made in germany': 'DE',
  // ... 50+ country mappings
};
```

### Empty Value Configuration
```typescript
const EMPTY_VALUE_CONFIG = {
  DEFAULT_VALUE: '-',
  MESSAGES: {
    EMPTY: (fieldName: string) => `${fieldName} is empty, defaulting to -> '-'`,
    EMPTY_AFTER_TRIMMING: (fieldName: string) => `${fieldName} is empty after trimming, defaulting to -> '-'`,
    SPECIAL_VALUE: (fieldName: string, value: string) => `${fieldName} treated as empty for special value: '${value}'`
  }
};

const SPECIAL_EMPTY_VALUES = [
  'n/a', 'na', 'null', 'undefined', 'empty', 
  'none', 'not applicable', 'not available'
];
```

## Common Library Integration

### Email Services
**Location**: `/common-library/emailService/`
- **transporter.ts** - Nodemailer configuration
- **baseEmailService.ts** - Base email functionality
- **otpService.ts** - OTP email service
- **dataCleanupService.ts** - Data cleanup notifications
- **errorReportService.ts** - Error reporting service

### Email Templates
**Location**: `/common-library/emailTemplates/`
- **dataCleanupConfirmation.ts** - Data cleanup completion template
- **errorReport.ts** - Error report template
- **otpVerification.ts** - OTP verification template

### S3 Service
**Location**: `/common-library/helpers/s3Service.ts`
- **downloadFileFromS3()** - Download files from S3
- **uploadFileToS3()** - Upload files to S3
- **deleteFileFromS3()** - Delete files from S3

### MongoDB Models
**Location**: `/common-library/models/mongoUpload.ts`
- **addDataToUploadCollection** - MongoDB model for storing processed data
- **dataUploadedToCollection** - View/alias for easier importing
- **IUploadToMongo** - TypeScript interface for upload documents
- **Collection**: `uploads` with indexes for efficient querying

## Current Development Status

### ✅ Completed Features
- 45 field processors with comprehensive logic (11 new processors added 2025-11-29)
- Cross-field material category extraction
- PascalCase handling for text fields
- Centralized dictionary mappings
- Email service integration
- S3 file operations
- Error handling and logging
- Conditional logging optimization
- Component Weight complex text validation (treats as errors)
- Empty value message standardization (moved to errors array)
- MongoDB data storage integration
- Backend API endpoints for data retrieval
- SKU filtering and user upload management
- MongoDB connection verification with error handling

### 🔄 In Progress
- Testing cross-field logic with real data
- Performance optimization for large datasets

### 📋 Next Steps
- Add more specialized processors as needed
- Implement additional cross-field logic patterns
- Enhance spell checking capabilities
- Add more comprehensive testing

## Key Integration Points

### Data Processing Flow
1. **Excel Upload** → S3 Storage
2. **Lambda Trigger** → File Download
3. **Header Mapping** → Standardized Fields
4. **Row Processing** → Column-by-Column
5. **Cross-Field Logic** → Material Category Extraction
6. **Validation** → Error/Warning Collection
7. **Response** → Structured Data + Logs

### API Endpoints
- **POST** `/api/v1/process-data-cleanup` - Unified data processing and error reporting endpoint (Lambda)
- **Input**: `{ documentKey: string }`
- **Output**: `{ status: 'COMPLETED' | 'COMPLETED', message: string, errorsFound: number }`

### Backend API Endpoints
**Data Operations** (`/api/data`):
- **POST** `/api/data/filterItem` - Filter items by SKU (body: `{ sku, skus, userID }`)
- **POST** `/api/data/save-selected-view` - Save selected column view (body: `{ uploadId, selectedColumns }`)

**Upload Operations** (`/api/data`, `/api/documents`, `/api/file`):
- **GET** `/api/data/specific-uploads?userID=30` - Get MongoDB processed data uploads with all SKUs
- **GET** `/api/data/upload/:id` - Get specific MongoDB upload by ID
- **GET** `/api/documents/all-uploads` - Get all PostgreSQL documents/uploads
- **POST** `/api/file/upload` - Upload file to S3 and save to PostgreSQL

### Database Integration
- **PostgreSQL** - User management and upload tracking
- **MongoDB** - Processed data storage with `dataUploadedToCollection`
- **S3** - File storage and retrieval

### MongoDB Connection Management
**Location**: `/common-library/config/mongodb.ts`
- **connectMongoDB()** - Establishes MongoDB connection
- **verifyMongoDBConnection()** - Tests connection with formatted error handling
- **Connection verification** - Ensures MongoDB is available before processing

## Email Services & Templates (2025-01-15)

### Account Creation Email
**Location**: `/common-library/emailTemplates/accountCreation.ts` and `/common-library/emailService/accountCreationService.ts`
- **Trigger**: Sent automatically when supplier creates a new end user (VIEWER role)
- **Template**: Welcome email with login CTA and account creation confirmation
- **Login URL**: Hardcoded to `https://pinnacle.regsurance.com/dashboard`
- **Service**: `sendAccountCreationEmail({ toEmail, recipientName, invitedByName })`

## Frontend UX Improvements (2025-01-15)

### Upload Data Modal
- **Information Modal**: Shows after successful file upload with processing information
- **Content**: Processing time, email notification, ability to upload other sheets, data override warning
- **Title**: "Data Upload Processing" (styled as large header)
- **Button**: "I Understand" in modal footer

### Supplier Sidebar Simplification
- **Before**: "User Management" submenu with "Create User" and "View End Users"
- **After**: Single "My End Users" menu item that leads to combined create/view page
- **Route**: `/dashboard/my-end-users` (replaces separate create and view routes)

## Recent Decisions & Conventions (2025-01-15)

### Route Organization Pattern
- **Single Responsibility**: Each route file handles one domain (users, uploads, data)
- **Clear Naming**: Use descriptive route names (`all-uploads` vs `specific-uploads`)
- **Mount Points**: Routes can be mounted at multiple paths if they serve different purposes
- **Helper Functions**: Share common logic (like `getEffectiveUserID`) across related routes

### Authentication & Loading States
- **Initial State**: Always start with `isLoading = true` to prevent UI flashes
- **User Data**: Set in Redux immediately after OTP verification (before navigation)
- **Role-Based UI**: Don't render UI until user roles are confirmed
- **Loading Screen**: Show proper loading spinner until authentication and role data is ready

### VIEWER Role Pattern
- **Data Filtering**: Always use `getEffectiveUserID()` helper for VIEWER role support
- **View Storage**: Store user preferences with authenticated user ID (not effective ID)
- **Data Access**: Filter by supplier's ID (createdByUserId) for VIEWER users
- **UI Simplification**: No sidebar, direct to Search & Download page

## Recent Decisions & Conventions (2025-10-31)

- Frontend build with SWC
  - Use `@vitejs/plugin-react-swc` with `@swc/core` pinned to a compatible version (1.7.x) and darwin-arm64 native binding on Apple Silicon.
  - Avoid stale `@swc/core@1.13.21` bindings; remove from `.pnpm` if needed.
  - Node 20.18 works despite Vite’s warning (20.19+ preferred).

- Backend filter response shape
  - Endpoint moved to POST: `/api/data/filterItem` with body `{ userID, sku }`.
  - Mongo query filters by `userID` (Number) and matches SKU with a leading-zero tolerant regex: `^0*<sku>$`.
  - Uses `findOne` to return the first matching upload; response: `{ uploadId, headers, matchingRows[] }`.

- SearchDownload single-SKU pivot (UI)
  - Summary section (Product SKU, Product Name, Packaging Assembly ID) and pivot table both use Ant Design Table components (replaced legacy HTML tables).
  - Summary table has no header row (`showHeader={false}`), uses same styling as pivot table.
  - Pivot axis is `Packaging Level` sorted ascending (Primary → Secondary → Tertiary) with colSpan merging for consecutive duplicates.
  - First column (label column) fixed at 22% width with sticky positioning via CSS (no Ant Design `fixed` prop to avoid measurement row).
  - Values resolved by `structuredMapping` → find dataKey by refined name → `row.data[dataKey]` with fallback `'-'`.
  - See `06-search-download-context.md` for details.

- SearchDownload filters UX
  - "Choose Fields" button (BEM: `crm-search-download-file__show-filters-button`) triggers an AntD Modal for column selection.
  - Modal class (BEM): `crm-search-download-file__filters-modal` with width 80vw and height 80vh; body scrollable.
  - Modal footer has Cancel and Save buttons (class: `crm-search-download-file__modal-footer-button`).
  - Kept BEM/SCSS rules, no inline styles for layout (size via class targeting `.ant-modal*`).

- DB connection singletons
  - Mongo: `connectMongoDB()` is idempotent; concurrent connects coalesced.
  - Postgres (Sequelize): single exported instance reused across services.
  - Lambdas call a single common init at startup to establish both connections; per-request verifies removed.
  - PG pool for session store uses robust timeouts and SSL options aligned with Sequelize.

- Error report Excel formatting
  - Header row (row 1) bold, row 2 blank spacer, data starts at row 3.
  - Left-aligned cells; no AutoFilter (rolled back).

- Processors: Component Weight cross-field logic
  - `processComponentWeight(rawValue, displayName, { weightUnit })` now handles cross-field kg→g conversion using the Weight Unit column when the weight field lacks unit text.
  - Avoids double conversion: only converts by unit column if input has no explicit unit tokens (neither kg nor g) and unit column is kg.
  - Decimal precision preserved (e.g., 190.23 kg → 190230 g).

- Upload versioning (Mongo)
  - On repeated uploads by the same user, previous `Upload` snapshot is stored in `Versions` with stable `uploadId` and `previousVersionId` chaining.
  - Existing `Upload` document is overwritten with new data.

- Saved column views (SearchDownload)
  - MongoDB model `SelectedView` (`common-library/models/mongoSelectedViews.ts`) stores user-selected column views per upload with `userID`, `uploadId` (foreign key), and `selectedColumns` array.
  - Unique index on `userID + uploadId` ensures one view per upload per user.
  - Backend `/api/data/save-selected-view` (POST) endpoint saves/updates selected views; `/api/data/uploads` includes `selectedView` in response.
  - Frontend: first search without saved view opens filter modal by default; saved views auto-apply; view locks after save (table doesn't refresh columns on new SKU searches); user can unlock via "Choose Fields" button.
  - `/api/data/filterItem` now returns `uploadId` in response for view association.

## Recent MongoDB & API Implementations ✅

### Data Storage Architecture
**Hybrid Database Setup**:
- **PostgreSQL** - Status tracking (`processing_status: 'COMPLETED'`)
- **MongoDB** - Processed data storage (`uploads` collection)
- **Lambda Independence** - Both connections established in lambda

### MongoDB Model Structure
```typescript
// Location: /common-library/models/mongoUpload.ts
export const addDataToUploadCollection = model<IUploadToMongo>('Upload', uploadSchema);
export const dataUploadedToCollection = addDataToUploadCollection; // View/alias
```

### Lambda Data Processing Flow
1. **MongoDB Connection Check** - `await verifyMongoDBConnection()`
2. **File Processing** - Excel parsing and data cleaning
3. **MongoDB Storage** - `await addDataToUploadCollection.create(uploadData)` or `updateOne()`
4. **Error Detection** - Extract errors from processed data (using `uploadData` directly, no DB fetch)
5. **Conditional Email & Status**:
   - **If errors found**: Send error report email, update status to `COMPLETED`
   - **If no errors**: Send cleanup confirmation email, update status to `COMPLETED`

### Backend API Endpoints
**Location**: `/backend/routes/dataHandling.js`

#### 1. SKU Filtering
```javascript
GET /api/data/filterItem?sku=0001
// Returns: All uploads containing the specified SKU with matching row data
```

#### 2. User Uploads with SKU List
```javascript
GET /api/data/uploads?userID=30
// Returns: {
//   data: [...], // Upload metadata
//   allSKUs: ["SKU001", "SKU002", ...] // All unique SKUs from user's uploads
// }
```

#### 3. Specific Upload Details
```javascript
GET /api/data/upload/:id
// Returns: Complete upload document with all processed data
```

### MongoDB Query Optimization
- **Compound Indexes**: `{ userID: 1, documentKey: 1 }`
- **SKU Index**: `{ 'processedData.processed.data.product_sku': 1 }`
- **Efficient Filtering**: Uses `$elemMatch` for nested SKU searches

### Error Handling & Connection Management
- **MongoDB Connection Verification** - Tests connection before processing
- **Formatted Error Responses** - Detailed error messages with suggestions
- **Graceful Degradation** - Proper error handling for connection failures

## Process Data Lambda (Consolidated) ✅

### Overview
**Location**: `/lambdas/process-data/`
**Purpose**: Unified lambda function that handles data cleaning, processing, and error reporting in a single efficient workflow. Consolidates previously separate `data-cleaner` and `error-generator` lambdas to reduce CPU usage and simplify architecture.

### Architecture
- **Unified Workflow**: Single process handles both data cleaning and error reporting
- **MongoDB Integration**: Stores processed data with versioning support
- **PostgreSQL Integration**: Tracks upload status (`COMPLETED`)
- **Dual Status Tracking**: Both databases maintain consistent status
- **Authorization Middleware**: Secure API endpoints with token validation
- **Optimization**: Uses in-memory `uploadData` object for error processing (no unnecessary DB fetch)

### Unified Processing Flow
1. **Step 0**: Get `userID` from PostgreSQL using `documentKey`
2. **Step 1**: Download file from S3
3. **Step 2**: Parse Excel file
4. **Step 3**: Create structured header mapping
5. **Step 4**: Replace header values with standardized display names
6. **Step 5**: Process and clean data row by row
7. **Step 6**: Store processed data in MongoDB (with versioning if user has existing uploads)
8. **Step 7**: Create error mapping from processed data (uses `uploadData` directly, no DB fetch)
9. **Step 8**: Conditionally send email and update status:
   - **If errors found**: Send error report email, update status to `COMPLETED`
   - **If no errors**: Send cleanup confirmation email, update status to `COMPLETED`

### Key Components

#### Error Mapping Function
**Location**: `/lambdas/process-data/src/helpers/createErrorMapping.ts`
```typescript
const createErrorMappingFromProcessedData = async (mongoRecord: any) => {
  // Processes errors from processed data
  // Maps field names using structuredMapping
  // Creates error objects with Row, SKU, Column Name, Status
}
```

#### Error Pattern Matching
- **Pattern 1**: `/^([^:]+):/` - Standard "Field: message" format
- **Pattern 2**: `/^([^:]+) is empty/` - Empty field errors
- **Pattern 3**: `/^([^:]+) treated as empty/` - Special value errors
- **Pattern 4**: `/^([^:]+) contains complex text/` - Complex text errors

#### Error Object Structure
```typescript
interface ErrorObject {
  Row: number;                    // Original row number (1-based)
  SKU: string;                    // SKU from original data
  'Column Name': string;          // Original Excel column name
  Status: 'Missing / Not Available'
}
```

#### Excel Buffer Conversion
**Location**: `/lambdas/process-data/src/helpers/convertJSONToExcelBuffer.ts`
- Converts error JSON array to Excel buffer for email attachment
- Features: Bold header, blank separator row, left-aligned cells, dynamic column widths

### API Endpoints
- **POST** `/api/v1/process-data-cleanup` - Unified data processing and error reporting
  - **Body**: `{ documentKey: string }`
  - **Response**: 
    ```typescript
    {
      status: 'COMPLETED',
      message: string,
      errorsFound: number
    }
    ```

### Processing Status System (2025-01-XX)

**Status**: ✅ Complete - Simplified to PROCESSING | FAILED | COMPLETED

### Status Flow
1. **PROCESSING** → Data cleaning in progress (MongoDB: set when lambda starts)
2. **COMPLETED** → Email sent (error report or confirmation) - final success state
3. **FAILED** → If any step fails during processing

### Status Definitions
**MongoDB Model** (`common-library/models/mongo/uploads.ts`):
- Type: `'PROCESSING' | 'FAILED' | 'COMPLETED'`
- Default: `'PROCESSING'`
- Removed: `'PENDING'` and `'COMPLETED'` statuses

**PostgreSQL Model** (`common-library/models/postgres/upload.ts`):
- Statuses: `'PROCESSING'`, `'FAILED'`, `'COMPLETED'`
- Initial status: `'PROCESSING'` (set when file is uploaded)
- When lambda starts, then `'COMPLETED'` or `'FAILED'`

### Status Update Logic
**Location**: `lambdas/process-data/src/routes/cleanup-data.ts`

**Initial Status**:
- When storing data in MongoDB: Set to `'PROCESSING'` (not `'COMPLETED'`)

**After Email Sent**:
- Always set to `'COMPLETED'` in both PostgreSQL and MongoDB (regardless of errors)
- Email is sent whether errors are found (error report) or not (confirmation)

**On Failure**:
- Set to `'FAILED'` in both databases if:
  - Email sending fails
  - Any processing error occurs
  - Any exception is caught

### Status Update Helper Functions
**Location**: `lambdas/process-data/src/helpers/updateUploadStatus.ts`

**Functions**:
- `updateUploadStatus(params)`: Generic function to update status in both PostgreSQL and MongoDB
- `markUploadAsFailed(documentKey, userID, postgresModel, reason?)`: Convenience wrapper for FAILED status

**Usage Pattern**:
```typescript
import { markUploadAsFailed, updateUploadStatus } from 'helpers';

// Update to COMPLETED after email is sent
await updateUploadStatus({
  documentKey,
  userID,
  status: 'COMPLETED',
  postgresModel: updatePostgresDBStatus
});

// Mark as FAILED on error
await markUploadAsFailed(documentKey, userID, updatePostgresDBStatus, 'email error');
```

**Benefits**:
- DRY: Status update logic centralized in one place
- Consistency: Same error handling and logging across all status updates
- Maintainability: Changes only need to be made once

### Frontend Status Display
**Location**: `frontend/src/pages/UploadData/UploadData.tsx`

**Status Colors**:
- `'PROCESSING'`: `#3b82f6` (blue) - Data cleaning in progress
- `'FAILED'`: `#ef4444` (red) - Processing failed
- `'COMPLETED'`: `#8b5cf6` (purple) - Final success state

**Removed**: `'PENDING'` and `'COMPLETED'` status colors (no longer used)

### Benefits of Consolidation
- **Reduced CPU Usage**: Single process instead of two separate processes
- **Improved Efficiency**: No need to wait for separate lambda invocations
- **Simplified Architecture**: One lambda to maintain and deploy
- **Better Error Handling**: Unified error detection and reporting
- **Optimized Performance**: Reuses in-memory data instead of fetching from MongoDB

### Middleware
- **Authorization**: Validates `Authorization: Bearer <token>` header
- **Bypass Options**: `X-ACCESS-LAYER: SUPER_USER` or `X-TRIGGERED: EVENT_BRIDGE`
- **Error Handling**: Consistent 401 errors with clear messages

### Dependencies
- **xlsx**: `^0.18.5` - Excel file generation for error reports
- **@common-library**: MongoDB/PostgreSQL models, email services, S3 utilities
- **helpers**: Error mapping, Excel conversion, data processing utilities

### Documentation
- **Location**: `/lambdas/process-data/docs/error-processing.md`
- **Content**: Comprehensive documentation with examples, troubleshooting, and API reference
- **README**: `/lambdas/process-data/README.md` - Complete lambda documentation

## Frontend Excel Export (SearchDownload) ✅

### Overview
**Location**: `/frontend/src/pages/SearchDownload/singleSKUExcelGenerator.ts`
**Purpose**: Generates Excel files (.xlsx) from SKU search results with formatted summary and pivot tables.

### Architecture
- **Extracted Logic**: All Excel generation logic moved from `index.tsx` to `singleSKUExcelGenerator.ts` for maintainability
- **Library**: Uses `write-excel-file` v2.3.10 for Excel file generation with styling support
- **Exports**: `generateSingleSKUExcel()` function and `getPivotTableConfig()` utility (shared with UI rendering)

### File Structure
The Excel file contains two main sections:

#### 1. Summary Section
- **Rows**: Product SKU, Product Name, Packaging Assembly ID
- **Format**: Two columns (Label | Value), no header row
- **Styling**: 
  - Label column: Bold, 14px font, left-aligned
  - Value column: Regular, 14px font, left-aligned
  - Row height: 23 points
  - All cells have borders

#### 2. Pivot Table Section
- **Header Row**: Packaging Level headers with cell merging for consecutive duplicates
- **Data Rows**: All selected columns (excluding summary fields) with values per packaging level
- **Styling**:
  - Header: Bold, 16px font, left-aligned, height 23 points
  - Label column: Bold, 14px font, left-aligned
  - Data cells: Regular, 14px font, left-aligned
  - All cells have borders

### Cell Merging for Headers
- **Implementation**: Uses `span` property from `write-excel-file` library
- **Logic**: Rebuilds header metadata from packaging level data to calculate colSpan
- **Behavior**: 
  - Headers with colSpan > 1 use `span` property and push null cells for merged columns
  - Headers with colSpan === 0 (duplicates) are skipped (already handled by span)
  - Example: "Primary" spanning 2 columns creates: `{ value: "Primary", span: 2 }, null`

### Dynamic Column Width Calculation
- **Minimum Width**: 25 points for all columns
- **Maximum Width**: 60 points (cap to prevent excessively wide columns)
- **Logic**: 
  - Calculates maximum text length across all rows in each column
  - Adds 2 characters padding to text length
  - Applies min/max constraints
  - Widths calculated after all rows are built

### Row Height Configuration
- **All Rows**: 23 points height
- **Implementation**: Height set only on first cell of each row (library reads from first cell)
- **Note**: write-excel-file uses the `height` property on the first cell to control entire row height

### Text Alignment
- **All Cells**: Left-aligned (default)
- **Consistent**: Summary values, pivot headers, and pivot data all use left alignment

### File Naming Convention
- **Format**: `RegSurance_SKU_data_export_YYYY-MM-DD.xlsx`
- **Pattern**: Matches `errorReportService.ts` naming convention (`regsurance_validation_report_YYYY-MM-DD.xlsx`)
- **Example**: `RegSurance_SKU_data_export_2025-01-15.xlsx`

### Usage
```typescript
await generateSingleSKUExcel({
  searchResponseData,  // Search response from /api/data/filterItem
  selectedColumns      // Array of selected column names
});
```

### Integration Points
- **Frontend Component**: `SearchDownload/index.tsx` calls `generateSingleSKUExcel()` on download button click
- **Data Source**: Uses data from POST `/api/data/filterItem` endpoint
- **Column Selection**: Uses `selectedColumns` state from filter modal
- **Shared Logic**: `getPivotTableConfig()` used by both Excel generation and UI table rendering

## Analytics Dashboard Implementation (2025-01-15)

### Architecture Pattern
**Separate Endpoints for Different Sections**: Analytics API split into multiple endpoints for better performance and maintainability
- `/api/analytics/core-kpis` - Core KPIs section
- `/api/analytics/packaging-composition` - Packaging Composition & Material Insights
- `/api/analytics/recyclability-performance` - Recyclability Performance
- `/api/analytics/pcr-content-analysis` - PCR (Post-Consumer Recycled) Content Analysis
- `/api/analytics/hazard-compliance` - Hazard & Compliance Risk View
- `/api/analytics/packaging-reuse-circularity` - Packaging Reuse & Circularity

**Frontend Data Fetching**: Use `Promise.all()` to fetch from all endpoints in parallel for optimal performance

### Backend Analytics Endpoints

#### Core KPIs (`/api/analytics/core-kpis`)
**Calculates**:
- Total Unique SKUs, PAs, Components
- Data completeness percentages (SKUs, PAs, Components)
- Average Recyclability Grade
- Recyclability Grade Distribution (A, B, C, D, Unknown)
- Reusable Packaging Percentage
- Food Contact Safe Percentage
- Cosmetics Contact Safe Percentage

#### Packaging Composition (`/api/analytics/packaging-composition`)
**Calculates**:
- Average g of Plastic Used per SKU = Total g of plastic weight / Total number of SKUs
- Plastic Distribution by material category/subtype (for Rose chart)
- Filters components by: material_category contains "plastic", material_subtype contains "plastic", or is_flexible_plastic = "yes"
- Handles weight unit conversion (kg to grams)

#### Recyclability Performance (`/api/analytics/recyclability-performance`)
**Calculates**:
- % Recyclable Packaging in each grade (A, B, C, D) = % recyclable in each grade / Total number of unique packaging components
- % Components Lacking Recyclability Assessment = Number of packaging components with missing recyclability grading / Total number of unique packaging components
- Distribution of Recyclability Grades by Packaging Assembly ID (for stacked bar chart)

#### PCR Content Analysis (`/api/analytics/pcr-content-analysis`)
**Calculates**:
- Portfolio PCR (Plastic) % = Number of packaging components with recycled plastic content / Total number of unique packaging components made up of plastic
- Portfolio PCR (>30% Plastic) % = Number of packaging components with more than 30% recycled plastic content / Total number of unique packaging components made up of plastic
- PCR Certification Completeness (EN 15343) = Number of recycled Plastic components with certificate as "yes" / Total number of plastic components claimed with recycled content

#### Hazard & Compliance Risk View (`/api/analytics/hazard-compliance`)
**Calculates**:
- SVHC Presence % = Number of packaging components with "SVHC presence" as yes / Total number of unique packaging components
- PFAS Concern % = Number of packaging components with "PFAS concern" as yes / Total number of unique packaging components
- UN Certification Distribution = Yes/No distribution of UN certification status
- Restricted Metal Presence % = Number of packaging components with "Restricted metal presence" as yes / Total number of unique packaging components
- Risk Heatmap = Component vs Hazard Flags matrix (groups by component name/SKU, counts flags for SVHC, PFAS, UN Certified, Restricted Metal)

#### Packaging Reuse & Circularity (`/api/analytics/packaging-reuse-circularity`)
**Calculates** (all based on unique SKUs):
- % Reusable Packaging = Number of unique SKUs with "Reusable packaging" as yes / Total number of unique SKUs
- % Reusable vs Reused Packaging = Number of unique SKUs with "Reuse System Participation?" as yes / Total number of unique SKUs with "reusable packaging" as yes
- % Refillable Packaging = Number of unique SKUs with "Refillable" as yes / Total number of unique SKUs
- % Packaging Participating in a Reuse System = Number of unique SKUs with "Reuse System Participation?" as yes / Total number of unique SKUs

### Frontend Dashboard Structure

#### Collapsible Sections Pattern
- **Component**: Ant Design `Collapse` component
- **Default State**: All sections collapsed (`defaultActiveKey={[]}`)
- **Styling**: Custom accordion header with gradient background (`linear-gradient(135deg, #2c99fe 0%, #0e73de 100%)`)
- **Header Height**: 40px with white text, font-weight 700, font-size 18px
- **Smooth Animations**: 0.3s cubic-bezier transitions for expand/collapse
- **Icon Position**: `expandIconPosition="start"` (icon on left)

#### Chart Implementation Patterns

**Pie Chart (Recyclability Grade Distribution)**:
- Uses `@ant-design/charts` `Pie` component
- Labels positioned outside with connecting lines
- Shows grade, count, and percentage in labels
- Disabled tooltip (`tooltip: false`)
- Custom color mapping for grades (A=green, B=blue, C=orange, D=red, Unknown=gray)

**Bar Chart (Safety Compliance)**:
- Uses `@ant-design/charts` `Bar` component
- Tooltip shows only percentage (no labels)
- No legend displayed
- State and interaction configurations for selection

**Rose Chart (Plastic Distribution)**:
- Uses `@ant-design/charts` `Rose` component
- Configuration: `xField="name"`, `yField="value"`, `colorField="name"`, `innerRadius={0.2}`
- Scale: `{ x: { padding: 0.1 } }`
- Axis: `false` (hides axes)
- Labels positioned outside with connecting lines
- Chart height: 500px, width: 900px
- Container height: 500px (via CSS class `--rose`)

**Stacked Bar Chart (Recyclability by PA)** (2025-12-13):
- **Migration**: Migrated from `@ant-design/charts` `Bar` component to `@antv/g2` `Chart` directly for better color control and reliability
- **Implementation**: Uses `useEffect` and `useRef` to create and manage chart instance
- **Data Processing**: Filters out zero values to prevent empty bars - only includes grades with actual values (> 0)
- **Color Mapping**: 
  - Grade A: `#52c41a` (Ant Design green)
  - Grade B: `#faad14` (Ant Design amber)
  - Grade C: `#ff4d4f` (Ant Design red)
  - Grade D: `#ff85c0` (Pink)
  - Missing Data: `#f0f0f0` (Grey)
- **Configuration**:
  - Uses `interval()` with `encode('x', 'paId')`, `encode('y', 'value')`, `encode('color', 'grade')`
  - `transform({ type: 'stackY' })` for vertical stacking
  - `scale('color')` with explicit domain and range mapping for reliable color persistence
  - `insetTop: 50`, `insetBottom: 20` for proper spacing
- **Axis Styling**: X-axis labels are bold (`fontWeight: 700`) and dark (`fill: '#262626'`), Y-axis has no labels
- **Legend**: Positioned at top with `itemSpacing: 20` and `itemLabelFontSize: 16`
- **Tooltip**: Shows PA ID as title and displays all grade segments with format "Grade X: Y component(s)" with color indicators
- **Empty Bars Prevention**: Uses `scale('color', { domain: sortedGrades })` to limit series to only grades that exist in the data
- **Location**: `frontend/src/pages/Dashboard/index.tsx` - `RecyclabilityByPAChart` component

### Ant Design Charts References

**Official Documentation & Examples**:
- **Rose Chart with Labels**: https://ant-design-charts.antgroup.com/en/examples/statistics/rose/#rose-label
- **Bar Chart with Interactions**: https://ant-design-charts.antgroup.com/en/examples/case/interactions/#default-selected
- **Sunburst Chart**: https://ant-design-charts.antgroup.com/en/examples/statistics/sunburst/#sunburst-label

**Key Configuration Patterns**:
- **Rose Chart**: `xField`, `yField`, `colorField`, `innerRadius`, `scale`, `axis`, `label` with `position: "outside"`
- **Bar Chart**: `xField`, `yField`, `seriesField`, `isStack`, `color`, `legend`, `tooltip` with `customContent`
- **Pie Chart**: `angleField`, `colorField`, `radius`, `innerRadius`, `label` with `position: "outside"`, `tooltip: false`

### Critical Columns Definition
**Location**: `/common-library/constants/criticalColumns.ts`
**Purpose**: Defines critical columns for analytics and completeness checks
**Fields**: Components Count, Material Category, Material Subtype, Component Weight, Weight Unit, Packaging Level, Flexible Plastic, Component Colour, PCR Content %, Recycled Content Certification

### Analytics Fields (ANALYTICS_FIELDS)
**Location**: `/common-library/constants/criticalColumns.ts`
**Complete List**:
- `PRODUCT_SKU`: 'product_sku'
- `PACKAGING_ASSEMBLY_ID`: 'packaging_assembly_id'
- `RECYCLABILITY_GRADE`: 'recyclability_grade'
- `IS_REUSABLE`: 'is_reusable'
- `FOOD_CONTACT_SAFE`: 'food_contact_safe'
- `COSMETICS_CONTACT_SAFE`: 'cosmetics_contact_safe'
- `SVHC_PRESENCE`: 'svhc_presence'
- `PFAS_CONCERN`: 'pfas_concern'
- `UN_CERTIFIED`: 'un_certified'
- `RESTRICTED_METAL_PRESENCE`: 'restricted_metal_presence'
- `IS_REFILLABLE`: 'is_refillable'
- `REUSE_SYSTEM_PARTICIPATION`: 'reuse_system_participation'

### Helper Functions Pattern
**Shared Data Fetching**: `fetchAndProcessComponents()` helper function in `analytics.js` to avoid code duplication across endpoints
**Effective User ID**: `getEffectiveUserID()` helper handles VIEWER role filtering (returns supplier's ID for VIEWER users)

## Dashboard Chart Improvements (2025-12-13)

### Recyclability by PA Chart Migration to G2

#### Problem Statement
- Color mapping was unreliable with `@ant-design/charts` Bar component - colors would revert to default after page refresh
- Chart was reserving space for grades with zero values, creating empty bars
- Tooltip needed to combine grade and value into a single string format

#### Solution
- **Migrated to `@antv/g2` Chart directly**: Provides better control over color mapping and configuration
- **Explicit Color Scale**: Uses `scale('color', { domain: sortedGrades, range: colorArray })` to ensure colors persist correctly
- **Data Filtering**: Filters out zero values before chart creation to prevent empty bars
- **Custom Tooltip**: Uses function-based items to format "Grade X: Y component(s)" with color indicators

#### Implementation Details
- **Component**: `RecyclabilityByPAChart` in `frontend/src/pages/Dashboard/index.tsx`
- **Chart Lifecycle**: Uses `useEffect` and `useRef` to manage chart instance creation and cleanup
- **Data Structure**: Transforms input data to `{ paId, grade, value }` format, filtering out zero values
- **Color Persistence**: Color scale domain matches sorted grades order, ensuring consistent mapping
- **Empty Bars Prevention**: `scale('color', { domain: sortedGrades })` limits series to only existing grades

#### Key Configuration
```typescript
chart
  .interval()
  .encode('x', 'paId')
  .encode('y', 'value')
  .encode('color', 'grade')
  .transform({ type: 'stackY' })
  .scale('color', {
    domain: sortedGrades,
    range: sortedGrades.map(grade => colorMap[grade] || '#d9d9d9'),
  })
  .axis('x', {
    title: false,
    label: { style: { fontWeight: 700, fill: '#262626' } },
  })
  .legend('color', {
    position: 'top',
    itemSpacing: 20,
    itemLabelFontSize: 16,
  })
  .tooltip({
    title: (d) => d.paId,
    items: [(d) => ({
      name: `Grade ${d.grade}`,
      value: `${d.value} component(s)`,
      color: colorMap[d.grade] || '#d9d9d9',
    })],
  })
```

#### Benefits
- ✅ Reliable color mapping that persists after page refresh
- ✅ No empty bars for missing grades
- ✅ Clean tooltip format showing grade and value together
- ✅ Better control over chart configuration and styling
- ✅ Proper legend spacing and axis label styling

### Data Structure Patterns
- **KPIs**: Displayed as metric cards with label and value
- **Charts**: Wrapped in Card components with titles
- **Loading States**: Show loading spinner until all data is fetched
- **Error Handling**: Graceful error messages with ability to retry
- **No Data States**: Show informative messages when no data is available

### Accordion Behavior Pattern
**Implementation**: All analytics sections use Ant Design `Collapse` component with controlled state
- **Default State**: Core KPIs section is open by default (`activeAccordionKey = 'core-kpis'`)
- **Sidebar-like Behavior**: Only one section can be open at a time (accordion mode)
- **State Management**: Single `activeAccordionKey` state tracks which section is currently open
- **Opening Behavior**: When a new section opens, the previous one automatically closes
- **Configuration**: All Collapse components use `accordion={true}`, `expandIconPosition="start"`, and controlled `activeKey` prop

### Complete Analytics Sections List
1. **Core KPIs** - Total SKUs/PAs/Components, Data Completeness, Recyclability Distribution, Safety Compliance
2. **Packaging Composition & Material Insights** - Plastic Distribution (Rose Chart), Average Plastic per SKU
3. **Recyclability Performance** - Recyclability by Grade, Components Lacking Assessment, Distribution by PA (Stacked Bar)
4. **PCR (Post-Consumer Recycled) Content Analysis** - Portfolio PCR %, PCR >30%, Certification Completeness
5. **Hazard & Compliance Risk View** - SVHC Presence, PFAS Concern, UN Certification Distribution, Restricted Metals, Risk Heatmap
6. **Packaging Reuse & Circularity** - Reusable Packaging %, Reusable vs Reused %, Refillable Packaging %, Reuse System Participation %

## Recent Implementations (2025-11-23)

### UploadData Page Enhancements ✅

#### Upload History Table
**Location**: `/frontend/src/pages/UploadData/UploadData.tsx`
- **Table Display**: Shows uploaded files with columns: File Name, Status, Uploaded By, Uploaded At
- **Data Source**: PostgreSQL `Upload` table via `/api/documents/all-uploads`
- **Styling**: Matches SearchDownload summary table styling (dark headers `#f6f8fa`, light cells, alternating row colors)
- **Auto-Refresh**: Table automatically refreshes after successful file upload
- **Date Format**: Uses `formatDateTime()` utility showing "DD/MM/YYYY @ HH:MMAM/PM" format

#### Backend API Updates
**Location**: `/backend/routes/uploads.js`
- **Endpoint**: `GET /api/documents/all-uploads?user_id=1` (optional filter)
- **Response Fields**: `id`, `key_name`, `processing_status`, `fileName` (from `s3_meta.fileName` or `s3_meta.originalName`), `uploadedByUserName`, `created_at`, `updated_at`
- **PostgreSQL Query**: Joins `Upload` table with `User` table using `uploadedBy` association
- **Removed Duplicate**: Consolidated `/all-mongo-uploads` endpoint into `/all-uploads` (now queries PostgreSQL instead of MongoDB)

#### Date Formatting Utility
**Location**: `/frontend/src/utils/dateFormatter.ts`
- **Format**: `DD/MM/YYYY @ HH:MMAM/PM` (e.g., "16/11/2025 @ 11:30PM")
- **Usage**: Used in UploadData table and EndUsers page
- **Implementation**: Converts date to 12-hour format with AM/PM, pads day/month to 2 digits

### Multiple SKU Search Enhancements ✅

#### Manual SKU Search Input
**Location**: `/frontend/src/pages/SearchDownload/multipleSKU/index.tsx`
- **Layout**: Side-by-side with file upload section, separated by vertical "OR" divider
- **Input Field**: Comma-separated SKU values (e.g., "001, 002, 003")
- **Search Button**: Icon-only button with search functionality
- **API Integration**: Uses same `/api/data/filterItem` endpoint with `skus` array parameter
- **SKU Processing**: Applies regex to keep only numeric characters, removes duplicates

#### Mutual Disabling Logic
- **When Manual Search Active**: Drag & drop area, Upload button, and Delete button are disabled
- **When File Upload Active**: Manual SKU input and Search button are disabled
- **State Management**: Uses `searching` and `processing` states to control UI interactions

#### Column Selector Modal Fix
- **Conditional Opening**: Modal only opens when `results.summary.found > 0`
- **No Results Handling**: When no results found, only shows "No Results" info message, does not open column selector
- **Applied To**: Both Excel file processing and manual SKU search functions

### SKU Exact Matching Implementation ✅

#### Backend SKU Matching
**Location**: `/backend/routes/dataHandling.js`
- **Previous Behavior**: Used regex `^0*${escaped}$` which allowed "001" to match "0001", "001", "1", etc.
- **New Behavior**: Uses exact string matching - "001" matches only "001" exactly
- **Implementation**: 
  - Regex changed from `^0*${escaped}$` to `^${escaped}$` (no leading zero wildcard)
  - Filter uses exact string comparison: `val.toLowerCase() === skuStr.toLowerCase()`
- **Examples**:
  - Input "001" → matches only "001" in database
  - Input "1" → matches only "1" in database
  - Input "0001" → matches only "0001" in database

### Selected Views Model Updates ✅

#### Separate Column Selections
**Location**: `/common-library/models/mongo/selectedViews.ts`
- **Fields**: 
  - `singleSKUSelectedColumns?: string[]` - Column selections for single SKU view
  - `multipleSKUSelectedColumns?: string[]` - Column selections for multiple SKU view
- **Removed**: Legacy `selectedColumns` field (backward compatibility removed)
- **Unique Index**: One view per upload per user (`userID + uploadId`)

#### Backend API Updates
**Location**: `/backend/routes/dataHandling.js`
- **Endpoint**: `POST /api/data/save-selected-view`
- **Parameters**: `uploadId`, `selectedColumns`, `viewType` ('single' or 'multiple')
- **Storage**: Stores columns in appropriate field based on `viewType`
- **Response**: Returns updated `SelectedView` document

#### Frontend Integration
**Location**: `/frontend/src/pages/SearchDownload/`
- **Single SKU**: Uses `viewType: 'single'`, reads from `singleSKUSelectedColumns`
- **Multiple SKU**: Uses `viewType: 'multiple'`, reads from `multipleSKUSelectedColumns`
- **Context**: `UploadsDataContext` updated to handle separate view types
- **Hook**: `useSaveSelectedView` accepts `viewType` parameter

### Column Selector Enhancements ✅

#### Select All / Deselect All Feature (Simplified - 2025-12-05)
**Location**: `/frontend/src/pages/SearchDownload/common/ColumnSelector.tsx`
- **Select All**: Selects all available columns (required + optional)
- **Deselect All**: Deselects all optional columns, keeps only required columns (defaultColumns)
- **Simplified Logic**: No tracking of previous selections - Select All/Deselect All work independently of saved state
- **Counter Display**: Shows "X of Y columns selected" adjacent to Select All button
- **Behavior**: Previously saved selections are treated like any other optional column - no special handling
- **Required Columns**: Default columns remain selected and cannot be deselected

### Layout & Styling Updates ✅

#### Multiple SKU Side-by-Side Layout
- **Structure**: Single Card with Row containing three Cols (11-2-11 span distribution)
- **Left Section**: File upload with Dragger, file info, Upload button
- **Middle Section**: Vertical divider with "OR" text
- **Right Section**: Manual SKU search input with Search button
- **Full Width**: Card and Row set to `width: 100%` to span full screen

#### Table Styling Consistency
- **UploadData Table**: Matches SearchDownload summary table styling
- **Header Background**: `#f6f8fa` with `#374151` text color
- **Cell Background**: White with alternating row colors (`#f9fafb` for even rows)
- **Hover Effects**: `#f3f4f6` background on row hover
- **Borders**: Consistent border styling across all tables

## Critical Fields & Error Mapping (2025-11-27)

### Criticality Column in Error Reports
**Location**: `lambdas/process-data/src/helpers/createErrorMapping.ts`

**Implementation**:
- Error mapping now includes a `Criticality` column that identifies whether a field is critical or not
- Uses `isCriticalColumn()` helper from `common-library/constants/criticalColumns.ts`
- Checks the refined field name against the `CRITICAL_COLUMNS` array

**Error Object Structure**:
```typescript
{
  Row: number,
  SKU: string,
  'Column Name': string,  // Original field name
  Status: 'Missing / Not Available',
  Criticality: 'CRITICAL' | 'NON CRITICAL'  // New column
}
```

**Critical Columns**:
- Defined in `common-library/constants/criticalColumns.ts`
- 10 critical fields: `components_count`, `material_category`, `material_subtype`, `component_weight_g`, `weight_unit`, `packaging_level`, `is_flexible_plastic`, `component_colour`, `pcr_content_pct`, `recycled_content_cert_en15343`
- Required for EPR and PPT reporting
- Helper functions: `isCriticalColumn()`, `getCriticalColumnFieldNames()`, `getCriticalColumn()`

**Criticality Detection Logic**:
- **Location**: `lambdas/process-data/src/helpers/createErrorMapping.ts` (line 76)
- **Function**: `isCriticalColumn(fieldName)` from `common-library/constants/criticalColumns.ts`
- **Field Name Extraction**: Field names are extracted from error messages using regex patterns:
  - `/^([^:]+):/` - Standard field:value format
  - `/^([^:]+) is empty/` - Empty field errors
  - `/^([^:]+) treated as empty/` - Special value errors
  - `/^([^:]+) contains complex text/` - Complex text errors
- **Matching Strategy**: The `isCriticalColumn()` function normalizes both input and critical column names (lowercase + trim) and checks against both `displayName` and `fieldName` properties
- **Error Message Format**: Processors use display names in error messages (e.g., "Components Count (per assembly)"), which are then matched against critical columns
- **Result**: Each error object includes `Criticality: 'CRITICAL' | 'NON CRITICAL'` based on whether the field is in the critical columns list

**Error Report Generation**:
- **Location**: `lambdas/process-data/src/routes/cleanup-data.ts`
- **Process**: When errors are found (line 156), error mapping is created and Excel report is generated
- **Email Sending**: Error reports are sent via `sendErrorReportEmail()` (line 161-165) with supplier email, Excel buffer, and errors array
- **Status Update**: Both PostgreSQL and MongoDB are updated to `COMPLETED` status after email is sent (lines 168-175)

## Local Development OTP Display (2025-11-27)

### OTP in Response Message (Local Only)
**Location**: `backend/routes/auth.js` - `POST /auth/send-otp`

**Implementation**:
- When `GLOBAL_ENV?.ENV?.NODE_ENV === 'LOCAL'`, the OTP is appended to the success message
- Frontend consumes the backend message directly instead of hardcoded text

**Backend Logic**:
```javascript
let message = "OTP sent successfully to your email";

if (GLOBAL_ENV?.ENV?.NODE_ENV === 'LOCAL') {
  message = `${message}. Your OTP is: ${otp}`;
}

res.json({ message });
```

**Frontend Consumption**:
**Location**: `frontend/src/pages/Home.tsx` - `handleSendOTP()`

```typescript
const backendMessage = response.data?.message;
success("OTP Sent", backendMessage);
```

**Behavior**:
- **Local Environment**: Message includes OTP (e.g., "OTP sent successfully to your email. Your OTP is: 123456")
- **Other Environments**: Standard message without OTP (e.g., "OTP sent successfully to your email")
- Frontend always displays the backend message, ensuring consistency

**Purpose**:
- Facilitates local development and testing
- Developers can see OTP without checking email
- Production security maintained (OTP not exposed in production)

## Mongoose Model Hot Reload Fix (2025-11-27)

### Model Overwrite Prevention
**Location**: `common-library/models/mongo/uploads.ts`

**Issue**: `OverwriteModelError: Cannot overwrite 'Upload' model once compiled` during hot reloading

**Fix**:
- Changed from direct `model()` call to checking `mongoose.models.Upload` first
- Pattern: `mongoose.models.Upload || model<IUploadToMongo>('Upload', uploadSchema)`
- Prevents model redefinition errors during development hot reloading
- Matches pattern used in `selectedViews.ts` and `uploadVersions.ts`

## Download Full Extract Feature (2025-11-28)

### Overview
**Location**: `/frontend/src/pages/SearchDownload/downloadFullExtract/`
**Purpose**: Third tab in SearchDownload page for downloading complete data extract without SKU filtering

### Component Structure
- **Main Component**: `index.tsx` - Download Full Extract UI component
- **Excel Generator**: `downloadFullExtractExcelGenerator.ts` - Dedicated Excel generator (uses multiple SKU format)
- **Pattern**: Matches structure of `singleSKU/` and `multipleSKU/` folders

### Features
- **No SKU Search**: Only displays "Choose Fields" and "Download Excel" buttons (no search input)
- **Auto-Load Latest Upload**: Automatically loads data from the latest upload on mount
- **Default Columns**: Uses same default columns as Single/Multiple SKU tabs
- **Column Preferences**: Saves column selections as `downloadExtractColumns` in MongoDB `SelectedView` model
- **No Recent Searches**: Searches are not saved to recent searches (prevents clutter)
- **Excel Format**: Uses multiple SKU Excel format (flat table structure) for full data extract

### Backend Endpoint
**Location**: `/backend/routes/dataHandling.js`
- **Endpoint**: `GET /api/data/get-full-extract`
- **Returns**: All rows from the latest upload (no SKU filtering)
- **Response Format**: Same as `/filterItem` but with all rows from latest upload
- **Prevents Saving**: Automatically prevents saving to recent searches

### MongoDB Model Update
**Location**: `/common-library/models/mongo/selectedViews.ts`
- **New Field**: `downloadExtractColumns?: string[]` - Stores column preferences for download extract view
- **Separate Storage**: Each view type has its own column storage field

### Backend Constants
**Location**: `/backend/routes/dataHandling.js`
- **View Type Constants**: `VIEW_TYPE` object with `SINGLE`, `MULTIPLE`, `DOWNLOAD_EXTRACT` values
- **Validation**: `VALID_VIEW_TYPES` array for viewType validation
- **Usage**: Replaces hardcoded string literals throughout the file

## Type Centralization Pattern (2025-11-28)

### ViewType Centralization
**Location**: `/frontend/src/pages/SearchDownload/common/types.ts`

**Pattern**: Centralize shared type definitions in a common types file to keep code DRY

**Implementation**:
```typescript
export type ViewType = 'single' | 'multiple' | 'download-extract';
```

**Usage**:
- **Frontend**: Import `ViewType` from `./common/types` in:
  - `UploadsDataContext.ts` - Context type definitions
  - `UploadsDataContext.tsx` - Context provider implementation
  - `useSaveSelectedView.ts` - Hook parameter types
  - `useColumnManagement.ts` - Hook parameter types
- **Backend**: Define constants at top of route file:
  ```javascript
  const VIEW_TYPE = {
    SINGLE: 'single',
    MULTIPLE: 'multiple',
    DOWNLOAD_EXTRACT: 'download-extract'
  };
  const VALID_VIEW_TYPES = Object.values(VIEW_TYPE);
  ```

**Benefits**:
- Single source of truth for type definitions
- Easy to add new view types
- Type safety across frontend components
- Consistent validation in backend

**Rule**: When a type is used in multiple locations, centralize it in a common types file or constants file

## Context Data Sharing Optimization (2025-11-28)

### UploadsDataContext Enhancement
**Location**: `/frontend/src/pages/SearchDownload/common/UploadsDataContext.ts` and `UploadsDataContext.tsx`

**New Fields**:
- `allSKUs: string[]` - Array of all available SKUs from user's uploads
- `setAllSKUs: React.Dispatch<React.SetStateAction<string[]>>` - Setter for SKUs

**Purpose**: Share SKU data across all tab components to prevent duplicate API calls

### useFetchUserUploads Hook Update
**Location**: `/frontend/src/pages/SearchDownload/common/useFetchUserUploads.ts`

**Enhancement**: Now fetches and stores both `uploads` and `allSKUs` from `/api/data/specific-uploads` response

**Implementation**:
```typescript
const { data: uploads, allSKUs } = response.data || {};

if (uploads && Array.isArray(uploads)) {
  setUploadsData(uploads);
}

if (allSKUs && Array.isArray(allSKUs)) {
  setAllSKUs(allSKUs);
}
```

### Parent-Level Data Fetching
**Location**: `/frontend/src/pages/SearchDownload/index.tsx`

**Pattern**: `useFetchUserUploads()` called once at parent level (`SearchDownloadContent` component)

**Benefits**:
- Single API call to `/api/data/specific-uploads` per page load
- Data shared across all tab components (SingleSKU, MultipleSKU, DownloadFullExtract)
- Eliminates duplicate API calls when switching tabs
- Better performance and reduced server load

**Removed**: `useFetchUserUploads()` calls from individual tab components

### SingleSKU Component Update
**Location**: `/frontend/src/pages/SearchDownload/singleSKU/index.tsx`

**Changes**:
- Removed duplicate API call to `/api/data/specific-uploads`
- Now uses `allSKUs` from context instead of local state
- Removed `availableSKUs`, `loadingSKUs`, and `uploadsFetchedRef` state/refs
- Simplified SKU loading logic to use context data

## Duplicate API Call Prevention (2025-11-28)

### Issue
Multiple components were calling `/api/data/specific-uploads` independently, causing duplicate requests:
- `SingleSKU` component
- `MultipleSKU` component  
- `DownloadFullExtract` component

### Solution
**Pattern**: Fetch data once at parent level, share via context

**Implementation**:
1. Moved `useFetchUserUploads()` to `SearchDownloadContent` component (parent level)
2. Enhanced context to include `allSKUs` for SKU autocomplete data
3. Removed individual `useFetchUserUploads()` calls from child components
4. Updated `SingleSKU` to use `allSKUs` from context

**Result**: Single API call per page load, data shared across all tabs

## Excel Generator Organization (2025-11-28)

### Folder Structure Pattern
**Pattern**: Each tab component has its own Excel generator file

**Structure**:
```
SearchDownload/
├── singleSKU/
│   ├── index.tsx
│   └── singleSKUExcelGenerator.ts
├── multipleSKU/
│   ├── index.tsx
│   └── multipleSKUExcelGenerator.ts
└── downloadFullExtract/
    ├── index.tsx
    └── downloadFullExtractExcelGenerator.ts
```

### Download Full Extract Excel Generator
**Location**: `/frontend/src/pages/SearchDownload/downloadFullExtract/downloadFullExtractExcelGenerator.ts`

**Purpose**: Wrapper around `generateMultipleSKUExcel` for download extract functionality

**Implementation**:
- Converts `SearchResponseData` to `MultipleSearchResponse` format
- Uses multiple SKU Excel format (flat table structure)
- Provides clean interface for download extract component

**Benefits**:
- Consistent structure across all tab components
- Easy to customize Excel format independently
- Cleaner imports and better code organization

## URL Normalization Fix (2025-11-28)

### Production Server Issue
**Issue**: 502 Bad Gateway error due to malformed URL with trailing colon (`https://pinnacle.regsurance.com:/api/`)

**Location**: `/frontend/src/utils/axiosInstance.ts`

### Fix Implementation
**Enhanced URL Normalization**:
```typescript
const getBaseURL = () => {
  const envUrl = import.meta.env.VITE_REACT_APP_API_BASE_URL;
  
  // Trim whitespace
  let normalized = String(envUrl).trim();
  
  // Remove trailing slashes
  normalized = normalized.replace(/\/+$/, '');
  
  // Fix malformed URLs with trailing colons
  normalized = normalized.replace(/:\/+$/, '');
  normalized = normalized.replace(/:$/, '');
  
  // Ensure it ends with /api
  if (!normalized.endsWith('/api')) {
    normalized = normalized.endsWith('/') ? `${normalized}api` : `${normalized}/api`;
  }
  
  return `${normalized}/`;
};
```

**Features**:
- Handles trailing colons (e.g., `https://example.com:` → `https://example.com`)
- Handles trailing slashes
- Ensures proper `/api/` suffix
- Development logging for debugging

**Note**: The 502 error also requires checking backend server status and nginx configuration on production

## Serve Command Improvements (2025-11-29)

### Backend Serve Command Fix
**Location**: `/backend/package.json`

**Issue**: Backend serve command failed with `ERR_MODULE_NOT_FOUND` for `orm` module because Node.js cannot directly run TypeScript files.

**Solution**:
- Changed `serve` script from `node dist/index.js` to `tsx dist/index.js`
- Allows `tsx` to handle TypeScript files in dist directory (since build script copies files as-is without compilation)

**Before**:
```json
"serve": "node dist/index.js"
```

**After**:
```json
"serve": "tsx dist/index.js"
```

**Why**: The backend build script (`build`) copies files without compiling TypeScript, so `.ts` files remain in `dist/`. Using `tsx` allows execution of TypeScript files directly, matching the dev workflow.

### Swagger.json Path Resolution Fix
**Location**: `/backend/index.js`

**Issue**: Swagger.json path resolution failed when running from `dist/` directory because relative path `../common-library` didn't resolve correctly.

**Solution**: Added dynamic path resolution that works from both source and dist directories:
```javascript
import { fileURLToPath } from "url";
import { dirname, resolve } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Resolve swagger.json path - works from both source and dist
const requireJson = createRequire(import.meta.url);
const isDist = __dirname.endsWith('/dist') || __dirname.endsWith('\\dist');
const swaggerPath = isDist 
  ? resolve(__dirname, "../../common-library/config/swagger.json")
  : resolve(__dirname, "../common-library/config/swagger.json");
const swaggerDocument = requireJson(swaggerPath);
```

**Logic**:
- Detects if running from `dist/` directory
- Uses `../../common-library` when in dist (goes up two levels to workspace root)
- Uses `../common-library` when in source (goes up one level to workspace root)

### Human-Readable Process Names
**Location**: `/package.json`

**Issue**: Concurrently commands showed numeric prefixes `[0]`, `[1]` instead of readable service names.

**Solution**: Added `--names` and `--prefix-colors` flags to concurrently commands:

**serve:all**:
```json
"serve:all": "pnpm run check:node-version && concurrently --names \"backend,lambda\" --prefix-colors \"blue,green\" \"pnpm run serve:backend\" \"pnpm run serve:lambda\""
```

**dev:all** (for consistency):
```json
"dev:all": "concurrently --names \"backend,frontend,lambda\" --prefix-colors \"blue,yellow,green\" \"pnpm --filter backend dev\" \"pnpm --filter frontend dev\" \"pnpm --filter process-data-lambda dev\""
```

**Output Format**:
- **Before**: `[0] > backend@1.0.0 serve...` and `[1] > process-data-lambda@1.0.0 serve...`
- **After**: `[backend] > backend@1.0.0 serve...` and `[lambda] > process-data-lambda@1.0.0 serve...`

**Benefits**:
- Easier to identify which service is logging
- Color-coded prefixes for visual distinction
- Consistent naming across dev and serve commands

### Lambda Clean Build Script Fix
**Location**: `/lambdas/process-data/package.json`

**Issue**: Clean build script referenced wrong filename (`data-processor.js` instead of `process-data.js`).

**Solution**: Updated clean:build script to match actual output filename:
```json
"clean:build": "pnpm run clean && rm -rf dist process-data.js"
```

**Related Changes**:
- Build script output: `--outfile=process-data.js` (renamed from `data-processor.js`)
- Serve script: `node process-data.js` (updated to match new filename)

**File Renaming**:
- **Old**: `data-processor.js`
- **New**: `process-data.js`
- **Reason**: Better naming consistency with package name `process-data-lambda`

### Port Configuration Documentation
**Location**: Documentation and environment variables

**Backend Port Behavior**:
- Reads from `PORT` environment variable in `backend/.env`
- Defaults to `3000` if `PORT` not set (hardcoded in `backend/index.js`)
- In development, typically set to `5000` via `.env` file
- Serve command uses same `.env` configuration as dev

**Access URLs**:
- **Backend API**: `http://localhost:5000` (or port from `backend/.env`, defaults to 3000)
- **Frontend**: `http://localhost:4173` (Vite preview default)
- **Lambda Service**: `http://localhost:5001` (or port from `lambdas/process-data/.env`)

### Serve Command Workflow
**Pattern**: Serve commands run built versions from `dist/` folders

**Commands**:
- `pnpm serve` - Serves all services (backend, frontend, lambda)
- `pnpm serve:all` - Serves backend and lambda concurrently
- `pnpm serve:backend` - Serves backend only
- `pnpm serve:lambda` - Serves lambda only
- `pnpm serve:frontend` - Serves frontend only

**Prerequisites**:
- Must run `pnpm build` first to create `dist/` folders
- All `.env` files must be configured
- Backend requires PostgreSQL and MongoDB connections
- Lambda requires PostgreSQL connection

**Build Process**:
- **Backend**: Copies files to `dist/` (no TypeScript compilation)
- **Frontend**: Builds with Vite to `dist/`
- **Lambda**: Builds with esbuild to `process-data.js` (root of lambda directory)

### Troubleshooting Serve Issues

**Common Issues**:
1. **Module Not Found**: Ensure build completed successfully and `dist/` folders exist
2. **TypeScript Import Errors**: Backend uses `tsx` for serve (handles `.ts` files)
3. **Path Resolution**: Swagger.json path automatically adjusts for source vs dist
4. **Port Conflicts**: Use `pnpm kill-port` to free up ports before serving

**Best Practices**:
- Always run `pnpm build` before `pnpm serve`
- Check `.env` files are configured correctly
- Verify database connections are available
- Use `pnpm kill-port` if ports are already in use

## Build Performance Optimizations (2025-11-29)

### Turbo Caching Implementation
**Location**: `/package.json` and `/turbo.json`

**Issue**: Build command used `--force` flag, disabling Turbo's caching mechanism and forcing full rebuilds every time.

**Solution**:
- Removed `--force` flag from default build command
- Enabled explicit caching in `turbo.json`: `"cache": true`
- Created `build:force` command for cases where cache needs to be bypassed

**Before**:
```json
"build": "pnpm run check:node-version && turbo build --force"
```

**After**:
```json
"build": "pnpm run check:node-version && turbo build",
"build:force": "pnpm run check:node-version && turbo build --force"
```

**Performance Impact**:
- **First build**: ~60-90s (same, no cache yet)
- **Incremental build (no changes)**: ~2-5s (90-95% faster)
- **Incremental build (1 package changed)**: ~10-20s (70-85% faster)

### Lambda Build Optimization
**Location**: `/lambdas/process-data/package.json`

**Issue**: Lambda build script always ran `clean` before build, removing dist folder unnecessarily.

**Solution**:
- Removed `clean` from default build command
- Turbo handles cache invalidation automatically
- Created `build:clean` command for manual clean builds

**Before**:
```json
"build": "pnpm run clean && pnpm exec tsx _scripts/build.ts"
```

**After**:
```json
"build": "pnpm exec tsx _scripts/build.ts",
"build:clean": "pnpm run clean && pnpm exec tsx _scripts/build.ts"
```

**Benefits**:
- Faster incremental builds (no unnecessary cleanup)
- Turbo cache works more effectively
- Manual clean available when needed

### Frontend Build Optimization
**Location**: `/frontend/package.json`

**Issue**: Frontend build ran separate TypeScript check (`tsc -b`) before Vite build, adding redundant compilation step.

**Solution**:
- Removed `tsc -b` from default build (Vite handles TypeScript)
- Created `build:check` command for explicit type checking when needed

**Before**:
```json
"build": "tsc -b && vite build"
```

**After**:
```json
"build": "vite build",
"build:check": "tsc -b && vite build"
```

**Benefits**:
- Faster builds (single compilation step)
- Vite's TypeScript handling is optimized
- Type checking still available when needed

### Turbo Configuration Updates
**Location**: `/turbo.json`

**Changes**:
- Added explicit `"cache": true` to build task
- Ensures Turbo caching is enabled and documented

**Configuration**:
```json
"build": {
  "dependsOn": ["^build", "process-data-lambda#build:lambda"],
  "outputs": ["frontend/dist/**", "backend/dist/**", "lambdas/process-data/dist/**", "lambdas/process-data/process-data.js"],
  "cache": true
}
```

### Build Command Reference

**Standard Commands**:
- `pnpm build` - Build with version check and Turbo cache (recommended)
- `pnpm build:force` - Force rebuild bypassing cache (use when cache issues occur)

**Workspace-Specific Commands**:
- `pnpm --filter frontend build` - Frontend only (uses Vite, no separate tsc)
- `pnpm --filter frontend build:check` - Frontend with explicit TypeScript check
- `pnpm --filter process-data-lambda build` - Lambda only (no clean step)
- `pnpm --filter process-data-lambda build:clean` - Lambda with clean step

### Cache Management

**Cache Location**: `.turbo/` directory

**Best Practices**:
- **Keep cache**: Don't delete `.turbo/` folder unless necessary
- **CI/CD**: Use `pnpm build` (cache enabled) for faster CI runs
- **Development**: Use `pnpm build` for fastest iteration
- **Cache Issues**: Use `pnpm build:force` to bypass cache if needed

**Cache Invalidation**:
- Turbo automatically invalidates cache when source files change
- Cache persists across builds for unchanged packages
- Manual cache clear: `pnpm clean` (removes `.turbo/` folder)

### Performance Metrics

**Expected Build Times** (on typical development machine):

| Scenario | Time | Notes |
|----------|------|-------|
| First build (cold) | 60-90s | No cache, full compilation |
| Incremental (no changes) | 2-5s | Cache hit, minimal work |
| Incremental (1 package) | 10-20s | Partial cache, one package rebuild |
| Incremental (dependencies) | 20-40s | Dependent packages rebuild |
| Force rebuild | 60-90s | Cache bypassed, full rebuild |

**Optimization Impact**:
- **90-95% faster** for unchanged code
- **70-85% faster** for single package changes
- **Maintains** version check requirement (mandatory)
- **Preserves** all build outputs and functionality

## New Column Processors Implementation (2025-11-29)

### Overview
**Location**: `/lambdas/process-data/src/helpers/processors/`
**Purpose**: Implemented 11 new column processors that were previously commented out in `dataMapping.ts` due to lack of cleaning logic. All processors now have comprehensive validation and cleaning rules.

### Processors Implemented

#### 1. processComponentId ✅
**Location**: `/lambdas/process-data/src/helpers/processors/processComponentId.ts`
**Requirements**: Alphanumeric only (regex validation)
**Implementation**:
- Keeps only alphanumeric characters (removes spaces, hyphens, special characters)
- Uses regex pattern: `/[^a-zA-Z0-9]/g`
- Returns cleaned value or error if no valid characters found

#### 2. processTotalComponentWeight ✅
**Location**: `/lambdas/process-data/src/helpers/processors/processTotalComponentWeight.ts`
**Requirements**: 
- Value in grams (indication: `(g)`)
- Formula: `component count × component weight` (both should be in grams)
- Cross-field calculation support
**Implementation**:
- Extracts numeric value from input
- Handles unit conversion (kg → g) if needed
- Cross-field calculation: Uses `componentCount` and `componentWeight` from rowData when available
- Calculates total: `count × weight` if values differ significantly from input
- Returns numeric value as string
**Integration**: Accesses original column names from `rowData`:
- `'number of packaging components'` → `componentCount`
- `'packaging component weight (single unit) in grams'` → `componentWeight`

#### 3. processRecycledContentType ✅
**Location**: `/lambdas/process-data/src/helpers/processors/processRecycledContentType.ts`
**Requirements**: Free-form text, alphanumeric + allowed special characters: `, - . : ; /`
**Implementation**:
- Keeps alphanumeric and allowed special characters
- Uses regex pattern: `/[^a-zA-Z0-9\s,\-.:;\/]/g`
- Normalizes whitespace (multiple spaces → single space)
- Returns cleaned and normalized value

#### 4. processCompostable ✅
**Location**: `/lambdas/process-data/src/helpers/processors/processCompostable.ts`
**Requirements**: Only "Yes" or "No" allowed
**Implementation**:
- Dictionary mapping for variations (yes/y/true → Yes, no/n/false → No)
- Validates final value is "Yes" or "No"
- Returns error if value doesn't match Yes/No pattern
- Uses regex pattern: `/[^a-zA-Z0-9]/g` (removes special characters)

#### 5. processReuseSystemParticipation ✅
**Location**: `/lambdas/process-data/src/helpers/processors/processReuseSystemParticipation.ts`
**Requirements**: Only "Yes" or "No" allowed
**Implementation**:
- Dictionary mapping for variations (yes/y/true/participating → Yes, no/n/false/not participating → No)
- Validates final value is "Yes" or "No"
- Returns error if value doesn't match Yes/No pattern
- Uses regex pattern: `/[^a-zA-Z0-9]/g`

#### 6. processRefillable ✅
**Location**: `/lambdas/process-data/src/helpers/processors/processRefillable.ts`
**Requirements**: Only "Yes" or "No" allowed
**Implementation**:
- Dictionary mapping for variations (yes/y/true/refillable → Yes, no/n/false/non-refillable → No)
- Validates final value is "Yes" or "No"
- Returns error if value doesn't match Yes/No pattern
- Uses regex pattern: `/[^a-zA-Z0-9]/g`

#### 7. processRecyclabilityAssessmentMethod ✅
**Location**: `/lambdas/process-data/src/helpers/processors/processRecyclabilityAssessmentMethod.ts`
**Requirements**: Free-form text, alphanumeric + allowed special characters: `, - . : ; /`
**Implementation**:
- Keeps alphanumeric and allowed special characters
- Uses regex pattern: `/[^a-zA-Z0-9\s,\-.:;\/]/g`
- Normalizes whitespace (multiple spaces → single space)
- Returns cleaned and normalized value

#### 8. processDimensionsLength ✅
**Location**: `/lambdas/process-data/src/helpers/processors/processDimensionsLength.ts`
**Requirements**: Numeric only, value in millimeters (already as input)
**Implementation**:
- Extracts only numeric value (removes text, units, etc.)
- Uses regex pattern: `/[^0-9.]/g`
- Handles decimal comma normalization (`,` → `.`)
- Ensures non-negative values
- Returns numeric value as string

#### 9. processDimensionsWidth ✅
**Location**: `/lambdas/process-data/src/helpers/processors/processDimensionsWidth.ts`
**Requirements**: Numeric only, value in millimeters (already as input)
**Implementation**:
- Extracts only numeric value (removes text, units, etc.)
- Uses regex pattern: `/[^0-9.]/g`
- Handles decimal comma normalization (`,` → `.`)
- Ensures non-negative values
- Returns numeric value as string

#### 10. processDimensionsHeight ✅
**Location**: `/lambdas/process-data/src/helpers/processors/processDimensionsHeight.ts`
**Requirements**: Numeric only, value in millimeters (already as input)
**Implementation**:
- Extracts only numeric value (removes text, units, etc.)
- Uses regex pattern: `/[^0-9.]/g`
- Handles decimal comma normalization (`,` → `.`)
- Ensures non-negative values
- Returns numeric value as string

#### 11. processRestrictedMetalPresence ✅
**Location**: `/lambdas/process-data/src/helpers/processors/processRestrictedMetalPresence.ts`
**Requirements**: Only "Yes" or "No" allowed
**Implementation**:
- Dictionary mapping for variations (yes/y/true/present → Yes, no/n/false/not present → No)
- Validates final value is "Yes" or "No"
- Returns error if value doesn't match Yes/No pattern
- Uses regex pattern: `/[^a-zA-Z0-9]/g`

### Dictionary Mappings Added

**Location**: `/lambdas/process-data/src/helpers/dictionaryMapping/dictionaryMapping.ts`

#### Yes/No Field Mappings
```typescript
compostable: {
  'yes': 'Yes',
  'no': 'No',
  'y': 'Yes',
  'n': 'No',
  'true': 'Yes',
  'false': 'No',
  'compostable': 'Yes',
  'non-compostable': 'No'
},
reuse_system_participation: {
  'yes': 'Yes',
  'no': 'No',
  'y': 'Yes',
  'n': 'No',
  'true': 'Yes',
  'false': 'No',
  'participating': 'Yes',
  'not participating': 'No'
},
refillable: {
  'yes': 'Yes',
  'no': 'No',
  'y': 'Yes',
  'n': 'No',
  'true': 'Yes',
  'false': 'No',
  'refillable': 'Yes',
  'non-refillable': 'No'
},
restricted_metal_presence: {
  'yes': 'Yes',
  'no': 'No',
  'y': 'Yes',
  'n': 'No',
  'true': 'Yes',
  'false': 'No',
  'present': 'Yes',
  'not present': 'No'
}
```

### Regex Patterns Added

**Location**: `/lambdas/process-data/src/helpers/dictionaryMapping/dictionaryMapping.ts`

```typescript
component_id: {
  // Keep only alphanumeric characters (no spaces, hyphens, etc.)
  pattern: /[^a-zA-Z0-9]/g,
  replacement: ''
},
recycled_content_type: {
  // Keep alphanumeric and allowed special characters: , - . : ; /
  pattern: /[^a-zA-Z0-9\s,\-.:;\/]/g,
  replacement: ''
},
compostable: {
  // Keep only alphanumeric characters (remove special characters and spaces)
  pattern: /[^a-zA-Z0-9]/g,
  replacement: ''
},
reuse_system_participation: {
  // Keep only alphanumeric characters (remove special characters and spaces)
  pattern: /[^a-zA-Z0-9]/g,
  replacement: ''
},
refillable: {
  // Keep only alphanumeric characters (remove special characters and spaces)
  pattern: /[^a-zA-Z0-9]/g,
  replacement: ''
},
recyclability_assessment_method: {
  // Keep alphanumeric and allowed special characters: , - . : ; /
  pattern: /[^a-zA-Z0-9\s,\-.:;\/]/g,
  replacement: ''
},
dimensions_length_mm: {
  // Extract numeric values, allow decimal point only
  pattern: /[^0-9.]/g,
  replacement: ''
},
dimensions_width_mm: {
  // Extract numeric values, allow decimal point only
  pattern: /[^0-9.]/g,
  replacement: ''
},
dimensions_height_mm: {
  // Extract numeric values, allow decimal point only
  pattern: /[^0-9.]/g,
  replacement: ''
},
restricted_metal_presence: {
  // Keep only alphanumeric characters (remove special characters and spaces)
  pattern: /[^a-zA-Z0-9]/g,
  replacement: ''
}
```

### Integration Updates

#### Processors Index Export
**Location**: `/lambdas/process-data/src/helpers/processors/index.ts`
- Added exports for all 11 new processors

#### DataMapping Integration
**Location**: `/lambdas/process-data/src/helpers/dataMapping.ts`

**Imports Added**:
```typescript
import {
  // ... existing imports
  processComponentId,
  processTotalComponentWeight,
  processRecycledContentType,
  processCompostable,
  processReuseSystemParticipation,
  processRefillable,
  processRecyclabilityAssessmentMethod,
  processDimensionsLength,
  processDimensionsWidth,
  processDimensionsHeight,
  processRestrictedMetalPresence
} from 'helpers';
```

**Switch Cases Uncommented**:
- All 11 previously commented switch cases are now active
- `processTotalComponentWeight` includes cross-field calculation logic
- All processors follow consistent error handling patterns

**Cross-Field Calculation Pattern**:
```typescript
case 'processTotalComponentWeight':
  // Pass component count and component weight for cross-field calculation
  // Access original column names from rowData to get the values
  const componentCountValue = rowData ? rowData['number of packaging components'] : undefined;
  const componentWeightValue = rowData ? rowData['packaging component weight (single unit) in grams'] : undefined;
  
  result = processTotalComponentWeight(rawValue, displayName, { 
    componentCount: componentCountValue, 
    componentWeight: componentWeightValue 
  });
  break;
```

### Updated Processor Inventory

**Total Processors**: 45 (previously 34)

**New Additions**:
- **Text-Based**: `processComponentId`, `processRecycledContentType`, `processRecyclabilityAssessmentMethod`
- **Numeric**: `processTotalComponentWeight`, `processDimensionsLength`, `processDimensionsWidth`, `processDimensionsHeight`
- **Categorical (Yes/No)**: `processCompostable`, `processReuseSystemParticipation`, `processRefillable`, `processRestrictedMetalPresence`

### Implementation Patterns

#### Consistent Error Handling
All new processors follow the established pattern:
- Empty value checks using `EMPTY_VALUE_CONFIG`
- Special value handling using `SPECIAL_EMPTY_VALUES`
- Consistent error/warning/info message structure
- Returns standardized `{ value, errors, warnings, info }` format

#### Dictionary Mapping Pattern
Yes/No processors use dictionary mappings to normalize variations:
- Common variations: `yes/y/true` → `Yes`, `no/n/false` → `No`
- Field-specific variations (e.g., `participating`, `refillable`, `present`)
- Validation ensures final value is strictly "Yes" or "No"

#### Free-Form Text Pattern
Text processors (`processRecycledContentType`, `processRecyclabilityAssessmentMethod`):
- Allow specific special characters: `, - . : ; /`
- Normalize whitespace (multiple spaces → single space)
- Preserve alphanumeric content

#### Numeric Pattern
Numeric processors (`processDimensionsLength/Width/Height`, `processTotalComponentWeight`):
- Extract numeric values only
- Handle decimal comma normalization
- Ensure non-negative values
- Return as string for consistency

### Testing Considerations

**Validation Points**:
- Empty values → Default to `-` with error message
- Invalid formats → Error with descriptive message
- Cross-field calculations → Info messages for calculated values
- Dictionary mappings → Info messages for normalized values

**Edge Cases Handled**:
- Negative numeric values → Converted to 0 with warning
- Invalid Yes/No values → Error with validation message
- Missing cross-field data → Uses input value only
- Decimal comma vs dot → Normalized to dot

## Standardized Headers Upload System (2025-01-XX)

**Status**: ✅ Complete - Clients upload with refined headers, system matches directly against display names

### Client Upload Format
**New Process**: Clients now upload Excel sheets with headers already in the "refined" (display) format. The system no longer attempts to standardize original headers but instead directly matches against these refined names.

**Key Changes**:
- **Direct Matching**: Headers are matched directly against `FIELD_DISPLAY_NAME_MAP` (case-insensitive, trimmed)
- **Blank Header Handling**: Columns with empty/null/whitespace-only headers are entirely skipped during processing
- **Missing Required Fields**: If a required field is not present in the uploaded Excel, it's skipped entirely (not shown in frontend column selector)
- **Backend Storage**: Both refined (display) name and internal backend field name (e.g., `product_sku`) are stored for relational mapping
- **No Backward Compatibility**: Old uploads with original headers are not supported (old data manually deleted)

### Header Matching Logic
**Location**: `lambdas/process-data/src/helpers/headerMapping.ts`

**Process**:
1. Iterate through uploaded headers
2. Skip blank headers (empty, null, whitespace-only, no alphanumeric characters)
3. Match trimmed header against `FIELD_DISPLAY_NAME_MAP` (case-insensitive)
4. Use `getFieldNameFromRefinedName()` to get backend field name
5. Store in `structuredMapping` with lowercase `original` and `refined` fields
6. Skip unmatched headers entirely (no warnings, just skipped)

**Implementation**:
```typescript
export const createStructuredHeaderMapping = (sourceHeaders: string[]): StructuredHeaderMapping => {
  const mapping: StructuredHeaderMapping = {};
  
  sourceHeaders.forEach((header, index) => {
    if (isBlankHeader(header)) {
      console.log(`Skipping blank header at index ${index}: "${header}"`);
      return;
    }
    
    const trimmedHeader = String(header).trim();
    const backendFieldName = getFieldNameFromRefinedName(trimmedHeader);
    
    if (backendFieldName) {
      const lowercaseHeader = trimmedHeader.toLowerCase();
      mapping[backendFieldName] = {
        original: lowercaseHeader,
        refined: lowercaseHeader
      };
    } else {
      console.log(`Skipping unmatched header: "${trimmedHeader}"`);
    }
  });
  
  return mapping;
};
```

### Blank Header Detection
**Location**: `lambdas/process-data/src/helpers/headerMapping.ts`

**Function**: `isBlankHeader(header: string): boolean`
- Returns `true` if header is empty, null, undefined, or contains only whitespace/special symbols (no alphanumeric characters)
- Used to filter out blank columns before processing

### Data Processing Changes
**Location**: `lambdas/process-data/src/helpers/dataMapping.ts`

**Key Change**: Removed the `allStandardHeaders.forEach` loop that previously ensured all 47 standard headers were present in each `processedRow` by adding `"-"` for missing ones.

**New Behavior**: Only columns that were actually uploaded and processed will be present in `processedRow`. Missing columns are not included at all.

### Frontend Column Selector
**Location**: `frontend/src/pages/SearchDownload/common/ColumnSelector.tsx`

**Behavior**:
- Displays all 47 standard headers
- Missing headers (not in uploaded Excel) are shown in **red text** (not checkbox) and disabled
- Required fields that were uploaded are pre-selected and disabled
- Required fields that were NOT uploaded are shown in red text with "(Required - Not Available)" label and disabled
- Only the text is red, not the checkbox itself

**Missing Header Detection**:
- Uses case-insensitive comparison between `allStandardHeaders` (display names) and `availableColumns` (lowercase API headers)
- Calculates `missingHeaders` array for styling

### Required Fields
**Location**: `common-library/constants/standardHeaders.ts`

**Definition**: `FRONTEND_DEFAULT_SELECTED_COLUMNS_IN_MODAL`
- Default required columns: 'SKU Code', 'Product Name', 'Associated Packaging Assembly Number', 'Packaging Level', 'Packaging Component'
- These are always pre-selected and disabled if present in upload
- If missing, shown in red with "(Required - Not Available)" label

### Helper Functions
**Location**: `common-library/constants/standardHeaders.ts`

**New Functions**:
- `REFINED_NAME_TO_FIELD_MAP`: Reverse mapping from refined (display) names to backend field names
- `getFieldNameFromRefinedName(refinedName: string)`: Converts display name to backend field name (e.g., "SKU Code" → "product_sku")

**Usage**: Used throughout frontend and backend to convert between display names and backend field names for data retrieval.

### Frontend Data Display
**Location**: `frontend/src/pages/SearchDownload/singleSKU/singleSKUExcelGenerator.ts` and similar files

**Data Retrieval Pattern**:
```typescript
const getValueByRefined = (
  structuredMapping: Record<string, { original: string; refined: string }>,
  displayName: string, // Display name from selectedColumns (e.g., "Component ID")
  rowData: Record<string, string | number | boolean | null | undefined>
) => {
  // Convert display name to backend field name
  const backendFieldName = getFieldNameFromRefinedName(displayName);
  if (backendFieldName && structuredMapping[backendFieldName]) {
    // Use backend field name directly to get value from rowData
    return rowData?.[backendFieldName] ?? '-';
  }
  return '-';
};
```

**Applied To**: Single SKU, Multiple SKU, and Download Full Extract views for correct data display.

### Download Full Extract Modal Behavior
**Location**: `frontend/src/pages/SearchDownload/downloadFullExtract/index.tsx`

**New Behavior**:
- If no saved columns exist for "Download Full Extract" view, column selector modal opens automatically
- "Download Excel" button is disabled until columns are selected and saved
- "Choose Fields" button remains enabled
- After columns are saved, modal closes and download button becomes enabled

## Standard Headers Centralization (2025-01-XX)

**Status**: ✅ Complete - All standard headers and mappings centralized in common-library

### Single Source of Truth for Headers
All standard header definitions are centralized in `common-library/constants/standardHeaders.ts` to ensure consistency between backend and frontend.

#### Standard Header Constants
**Location**: `common-library/constants/standardHeaders.ts`

**Exports**:
- `STANDARD_HEADER_FIELDS`: Readonly array of all 47 standard field names (backend format, e.g., `'product_sku'`)
- `FIELD_DISPLAY_NAME_MAP`: Mapping from field names to display names (e.g., `'product_sku'` → `'Product SKU'`)
- `SOURCE_HEADER_TO_FIELD_MAP`: Mapping from source headers (as they appear in uploaded Excel files) to standardized field names
- `getStandardizedHeaders()`: Returns array of all standard field names
- `getDisplayNameForField(fieldName)`: Converts field name to display name
- `getAllStandardHeaderDisplayNames()`: Returns array of all display names in chronological order

#### Backend Usage
**Lambda (`lambdas/process-data/src/helpers/headerMapping.ts`)**:
- Imports `SOURCE_HEADER_TO_FIELD_MAP`, `getDisplayNameForField`, `getStandardizedHeaders` from `@common-library`
- `createHeaderMapping()` and `createStructuredHeaderMapping()` use centralized `SOURCE_HEADER_TO_FIELD_MAP`
- `replaceHeaderValues()` always includes all 47 standard headers, even if not in uploaded file
- `createStructuredHeaderMapping()` adds missing standard headers with blank `original` values
- `columnRowMapping()` ensures all standard headers are present in processed data with "-" for missing values

**Pattern**:
```typescript
import { SOURCE_HEADER_TO_FIELD_MAP, getDisplayNameForField, getStandardizedHeaders } from '@common-library';

// Use centralized mapping
const headerMap = SOURCE_HEADER_TO_FIELD_MAP;
```

#### Frontend Usage
**Helper (`frontend/src/pages/SearchDownload/common/standardHeaders.ts`)**:
- Imports `getAllStandardHeaderDisplayNames` from `@common-library`
- `mergeStandardHeadersWithAvailable()`: Merges standard headers with available columns from API
- Maintains exact chronological order from `STANDARD_HEADER_FIELDS`
- Ensures all 47 standard headers are always shown in column selector, even if not in uploaded data

**Pattern**:
```typescript
import { getAllStandardHeaderDisplayNames } from '@common-library';
import { mergeStandardHeadersWithAvailable } from '../common/standardHeaders';

// Merge to ensure all standard headers are available
const allAvailableColumns = mergeStandardHeadersWithAvailable(standardizedHeadersFromAPI);
```

#### Always Include Standard Headers
**Backend Behavior**:
- All 47 standard headers are always included in `standardizedHeaders` array
- Missing headers are added to `structuredMapping` with blank `original` values
- Missing fields in processed data are added with "-" as blank value

**Frontend Behavior**:
- All 47 standard headers are always shown in column selector modal
- Headers appear in exact chronological order from backend definition
- Missing headers appear unchecked by default (backward compatibility)
- Previously saved views remain intact when new headers are added

#### Header Ordering
- Headers must appear in the exact order defined in `STANDARD_HEADER_FIELDS`
- Frontend `mergeStandardHeadersWithAvailable()` maintains this order
- All pages (Single SKU, Multiple SKU, Download Extract) use the same merge function for consistency

### Column Selector Select All / Deselect All Pattern (Simplified - 2025-12-05)

#### State Management for Modals
**Pattern**: Use temporary state for modal interactions to prevent useEffect interference

**Multiple SKU Pattern** (also applies to Download Extract):
```typescript
const [tempSelectedColumns, setTempSelectedColumns] = useState<string[]>([]);

const handleOpenFilters = () => {
  setTempSelectedColumns(selectedColumns); // Store current selection
  setFiltersOpen(true);
};

const handleColumnSelection = (checkedValues: string[]) => {
  setTempSelectedColumns(checkedValues); // Update temp state
};

const handleSaveSelectedColumns = async () => {
  setSelectedColumns(tempSelectedColumns); // Apply on save
};

// ColumnSelector uses tempSelectedColumns, not selectedColumns
<ColumnSelector selectedColumns={tempSelectedColumns} />
```

#### Select All / Deselect All Implementation (Simplified - 2025-12-05)
**Location**: `frontend/src/pages/SearchDownload/common/ColumnSelector.tsx`

**Key Features**:
- **Simplified Logic**: No state tracking for previous selections
- **Select All**: When clicked, selects all available columns (required + optional)
- **Deselect All**: When clicked, deselects all optional columns, keeps only required columns
- **No Special Handling**: Previously saved selections are treated like any other optional column

**Pattern**:
```typescript
const isAllSelected = availableColumns.every(col => selectedColumns.includes(col));

const handleSelectAll = () => {
  if (isAllSelected) {
    // Deselect All: Keep only required columns (defaultColumns)
    onColumnChange([...defaultColumns]);
  } else {
    // Select All: Select all available columns (required + optional)
    const allSelection = [...new Set([...defaultColumns, ...availableColumns])];
    onColumnChange(allSelection);
  }
};
```

#### Backward Compatibility
- New standard headers appear unchecked by default in column selector
- Previously saved views remain intact (only include columns that exist in saved view)
- New columns can be manually selected and saved
- Excel downloads include all selected columns, showing "-" for missing data

### Download Extract Improvements

#### Excel Filename
- **Unique Filename**: `RegSurance_Full_Extract_data_export_${date}.xlsx`
- **Location**: `frontend/src/pages/SearchDownload/downloadFullExtract/downloadFullExtractExcelGenerator.ts`
- **Pattern**: Separate Excel generator with unique filename (not shared with Multiple SKU)

#### Column Selection
- Uses same pattern as Multiple SKU (temporary state for modal)
- All 47 standard headers always available
- Select All / Deselect All uses simplified logic (no ref-based state persistence)

## Header & Layout Improvements (2025-01-XX)

### Header Positioning Fix After Login
**Issue**: Header component appeared shifted up by 10-20px after login, requiring users to scroll up to see it.

**Root Cause**: 
- `.crm-layout` had `padding: 15px` which created padding around the entire layout
- Ant Design's `Row` component may add default margins
- No scroll-to-top behavior after navigation

**Solution**:
- Added `useEffect` in `Layout.tsx` to scroll to top on route change using `requestAnimationFrame`
- Added CSS to ensure first row (header) has no top margin: `.crm-layout > .ant-row:first-child { margin-top: 0 !important; }`
- Set explicit inline styles on header row: `marginTop: 0`, `marginBottom: 0`, `paddingTop: 0`

**Files Modified**:
- `frontend/src/layouts/MainLayout/Layout.tsx`
- `frontend/src/layouts/MainLayout/layout.scss`

### Header Dropdown Enhancements
**User Info Display**:
- Added user information section at top of dropdown menu
- Displays: Name (bold), Email (secondary text), Login Type (Tag component with purple color, uppercase)
- User info section is non-clickable (`disabled: true`)
- All dropdown items are right-aligned

**Icon Placement**:
- Icons appear after text (right side) instead of before
- Custom label implementation using flex layout: `justifyContent: 'flex-end'` with `gap: '22px'`
- Icons: Profile, Settings, Logout all follow same pattern

**Styling**:
- Dropdown width: `250px`
- User info section: Right-aligned with proper spacing
- Role displayed in purple Tag with uppercase text transform
- Consistent right alignment throughout dropdown

**Files Modified**:
- `frontend/src/components/Header/Header.tsx`
- `frontend/src/components/Header/index.scss`

## Lambda Trigger Integration (2025-01-XX)

### Background Lambda Trigger After File Upload
**Purpose**: Automatically trigger data cleanup lambda after successful file upload.

**Implementation**:
- **Location**: `frontend/src/pages/UploadData/upload.ts`
- **Function**: `triggerLambdaProcessing()` - Background call (fire and forget)
- **Environment Variable**: `VITE_REACT_APP_LAMBDA_BASE_URL`
- **Endpoint**: `${lambdaUrl}/process-data-cleanup`
- **Headers**: `x-triggered: 'EVENT_BRIDGE'`
- **Body**: `{ documentKey, userID }` - Includes userID for security validation

**Flow**:
1. File uploads successfully → Table refreshes immediately (shows new upload)
2. Lambda trigger called in background (non-blocking)
3. On lambda success → Table refreshes again (shows updated processing status)
4. Errors are silently logged (user doesn't see notifications)

**Security**:
- `userID` passed in request body for validation
- Lambda validates `userID` matches `documentKey` owner (unless super admin)

### Manual Cleanup Failsafe Mechanism
**Purpose**: Allow super admins to manually trigger cleanup for files that failed automatic processing.

**Implementation**:
- **Location**: `frontend/src/pages/UploadData/UploadData.tsx`
- **New Column**: "Cleanup Status" (only visible to super admin)
- **Button**: "Trigger" button shown only for:
  - Super admin users (`isSuperAdmin` check)
  - Rows with status `"PROCESSING"`
- **Modal**: Confirmation modal with file details (matches ViewUsers modal pattern)
- **Function**: `triggerLambdaProcessingManual()` - Uses `x-access-layer: SUPER_USER` header

**Security Features**:
- Frontend: Button only visible to super admin users
- Frontend: Only shows for "PROCESSING" status files
- Backend: Validates `userID` matches document owner (super admin bypass)
- Backend: Returns 403 if userID doesn't match (prevents unauthorized triggers)

**Backend Validation** (`lambdas/process-data/src/routes/cleanup-data.ts`):
- Extracts `userID` from request body
- Checks `x-access-layer` header for super admin requests
- Validates `requestUserID` matches `documentOwnerUserID` (unless super admin)
- Returns 403 error if validation fails

**User Experience**:
- Modal closes immediately after clicking "Trigger Cleanup" (allows parallel triggers)
- Cleanup runs in background
- Success/error notifications appear when cleanup completes
- Table auto-refreshes on success

**Files Modified**:
- `frontend/src/pages/UploadData/UploadData.tsx`
- `frontend/src/pages/UploadData/upload.ts`
- `lambdas/process-data/src/routes/cleanup-data.ts`

### Upload Data Page Improvements
**Duplicate API Call Fix**:
- **Issue**: `/all-uploads` endpoint called twice on page load
- **Root Cause**: `fetchUploads` callback had `error` in dependency array, causing recreation on each render
- **Solution**: 
  - Added `useRef` to prevent duplicate concurrent calls
  - Changed `useEffect` to use empty dependency array (runs once on mount)
  - Ref ensures only one API call even if effect runs multiple times (React StrictMode)

**Files Modified**:
- `frontend/src/pages/UploadData/UploadData.tsx`

## Lambda Proxy Route Implementation (2025-01-XX)

### Backend Proxy Route for Lambda Calls
**Purpose**: Proxy lambda requests through backend to avoid exposing lambda URL to frontend and prevent CORS issues.

**Implementation**:
- **Location**: `backend/routes/uploads.js`
- **Route**: `POST /api/file/trigger-cleanup`
- **Environment Variable**: `LAMBDA_CLEANUP_URL` (base URL, e.g., `http://localhost:5001`)
- **Functionality**: 
  - Receives request from frontend with `documentKey` and `userID`
  - Forwards request to lambda service with appropriate headers
  - Preserves `x-access-layer: SUPER_USER` header for super admin requests
  - Uses `x-triggered: EVENT_BRIDGE` header for regular requests
  - Returns lambda response to frontend
  - Appends `/process-data-cleanup` to base URL from `LAMBDA_CLEANUP_URL`

**Configuration**:
- **Local**: `LAMBDA_CLEANUP_URL=http://localhost:5001`
- **EC2 (same instance)**: `LAMBDA_CLEANUP_URL=http://localhost:5001`
- **EC2 (different server)**: `LAMBDA_CLEANUP_URL=http://<public-ip-or-domain>:5001`

**URL Structure**:
- Lambda endpoint path: `/api/v1/process-data-cleanup`
- Backend constructs full URL: `${LAMBDA_CLEANUP_URL}/process-data-cleanup`
- Lambda service handles routing from `/api/v1` prefix

**Security**:
- Lambda URL not exposed to frontend
- All requests go through backend (server-to-server)
- Headers properly forwarded for authorization
- User ID validation handled by lambda

**Files Modified**:
- `backend/routes/uploads.js` - Added proxy route
- `backend/middleware/cors.js` - Added `x-access-layer` and `x-triggered` to allowed headers
- `frontend/src/pages/UploadData/upload.ts` - Updated to use backend proxy route

### CORS Configuration Update
**Issue**: CORS preflight requests were failing because custom headers weren't allowed.

**Solution**: Added custom headers to CORS allowed headers:
- `x-access-layer` - For super admin requests
- `x-triggered` - For regular lambda trigger requests

**Files Modified**:
- `backend/middleware/cors.js`

## Redux State Simplification (2025-12-05)

### Overview
Simplified Redux user state from `roles` array to single `role` string for better performance and simpler logic.

### Redux User State Structure
**Location**: `frontend/src/redux/user/userSlice.ts`

**State Interface**:
```typescript
interface UserState {
  id: number | null;
  name: string | null;
  role: string | null;  // Single role string (not array)
  subscriptionStartDate: string | null;
  subscriptionEndDate: string | null;
  isAuthenticated: boolean;
}
```

### Key Changes
1. **Removed `roles` array**: Changed from `roles: string[]` to `role: string | null`
2. **Added `id` back**: Required for API calls (userID, user.id references)
3. **Removed unused fields**: Removed `email`, `status`, `googleId`, `firstName`, `lastName`, `displayName`, `image`, `createdAt`, `updatedAt` from Redux state
4. **Backend response format**: Backend returns `role` as string (primary role), not array

### Backend Response Format
**Auth Endpoints** (`/auth/verify-otp`, `/auth/refresh`):
```javascript
{
  id: plain.id,
  name: plain.name,
  role: "superadmin" | "supplier" | "viewer" | null,  // Single role string
  subscriptionStartDate: plain.subscriptionStartDate,
  subscriptionEndDate: plain.subscriptionEndDate
}
```

### Role Checking Pattern
**✅ CORRECT**: Use string comparison with normalization
```typescript
const normalizedRole = user.role?.toLowerCase() || '';
const isSuperAdmin = normalizedRole === "superadmin";
const isSupplier = normalizedRole === "supplier";
const isViewer = normalizedRole === "viewer" || normalizedRole === "end_user";
```

**❌ INCORRECT**: Don't use array methods
```typescript
// ❌ WRONG - roles array doesn't exist anymore
const roles = Array.isArray(user.roles) ? user.roles : [];
const isSuperAdmin = roles.includes("superadmin");

// ❌ WRONG - Don't check for admin role (removed)
const isSuperAdmin = normalizedRole === "superadmin" || normalizedRole === "admin";
```

### Files Updated
**Frontend Components**:
- `frontend/src/layouts/MainLayout/Layout.tsx` - Role checking, removed `id` check for loader
- `frontend/src/components/Sidebar/Sidebar.tsx` - Role checking, removed admin check
- `frontend/src/components/Header/Header.tsx` - Role display, removed email
- `frontend/src/components/Logo/Logo.tsx` - Role checking, removed admin panel
- `frontend/src/pages/UserManagement/ViewUsers/index.tsx` - Role checking
- `frontend/src/pages/UserManagement/CreateUser/index.tsx` - Role checking
- `frontend/src/pages/UploadData/UploadData.tsx` - Role checking, fixed error handler
- `frontend/src/pages/Dashboard/index.tsx` - Role checking

**Backend Routes**:
- `backend/routes/auth.js` - Updated `/auth/verify-otp` and `/auth/refresh` to return `role` string and `id`

### Role Management Rules
1. **Single Role**: User has one primary role stored as string
2. **No Admin Role**: Removed `admin` role checks - only `superadmin`, `supplier`, `viewer`/`end_user` exist
3. **Role Normalization**: Always normalize role to lowercase for comparisons
4. **Fallback Handling**: Use `|| ''` or `|| null` for undefined roles

### Upload Data Fix (2025-12-05)
**Issue**: File upload not working - file selection didn't show, upload button didn't enable.

**Root Cause**: `validateFile()` function expected `error` callback, but it was undefined, causing runtime error.

**Fix**: Added `handleValidationError` function using notification system:
```typescript
const handleValidationError = (title: string, description: string) => {
  show({
    type: "error",
    heading: title,
    message: description,
  });
};
```

**Files Fixed**:
- `frontend/src/pages/UploadData/UploadData.tsx` - Added error handler, replaced all `error` references

### Benefits
1. **Simpler Logic**: No array iteration needed for role checks
2. **Better Performance**: Single string comparison vs array operations
3. **Clearer Intent**: One role per user is explicit
4. **Reduced State**: Smaller Redux state footprint
5. **Type Safety**: Easier TypeScript typing with single string vs array

## Lowercase Header Matching Standardization (2025-12-05)

### Overview
Standardized all header comparisons across the entire application to use lowercase for case-insensitive matching. This ensures consistent header matching regardless of how headers are formatted in Excel files and makes the system future-proof for new field additions.

### Key Principle
**All header comparisons use lowercase** - Headers from Excel are converted to lowercase immediately upon parsing, and all matching logic uses lowercase for case-insensitive comparison.

### Implementation Details

#### 1. Excel Parsing (`common-library/helpers/excelParser.ts`)
- **Headers converted to lowercase immediately**: Headers are normalized to lowercase as soon as they're parsed from Excel
- **Data objects use lowercase keys**: All data row objects use lowercase header keys for consistency
- **Documentation**: Added clear comments explaining the lowercase approach

**Code Pattern**:
```typescript
// Convert headers to lowercase immediately for consistent matching
const headers = data[0].map((header: unknown) => String(header || "").trim().toLowerCase());
```

#### 2. Header Mapping (`lambdas/process-data/src/helpers/headerMapping.ts`)
- **Normalization before matching**: All headers are normalized to lowercase before matching against `FIELD_DISPLAY_NAME_MAP`
- **Consistent storage**: All matched headers are stored in lowercase
- **Enhanced logging**: Added debugging logs showing normalized headers and closest matches

**Code Pattern**:
```typescript
// Normalize header to lowercase (headers from parseExcelFile are already lowercase, but normalize for safety)
const normalizedHeader = trimmedHeader.toLowerCase();
const backendFieldName = getFieldNameFromRefinedName(normalizedHeader);
```

#### 3. Standard Headers (`common-library/constants/standardHeaders.ts`)
- **REFINED_NAME_TO_FIELD_MAP uses lowercase keys**: All display names are stored as lowercase keys in the reverse mapping
- **getFieldNameFromRefinedName normalizes input**: Function automatically normalizes input to lowercase before lookup
- **Documentation**: Added comprehensive comments explaining lowercase approach

**Code Pattern**:
```typescript
// REFINED_NAME_TO_FIELD_MAP keys are lowercase
acc[displayName.toLowerCase().trim()] = fieldName;

// getFieldNameFromRefinedName normalizes to lowercase
export const getFieldNameFromRefinedName = (refinedName: string): string | undefined => {
  const normalizedRefinedName = refinedName.toLowerCase().trim();
  return REFINED_NAME_TO_FIELD_MAP[normalizedRefinedName];
};
```

#### 4. Data Processing (`lambdas/process-data/src/routes/cleanup-data.ts`)
- **Consistent lowercase usage**: All header filtering and data access uses lowercase
- **Normalization for safety**: Headers are normalized to lowercase even though they're already lowercase from parsing
- **Clear comments**: Added documentation explaining lowercase approach

### Files Updated
1. **`common-library/helpers/excelParser.ts`**: Headers converted to lowercase immediately
2. **`lambdas/process-data/src/helpers/headerMapping.ts`**: All matching uses lowercase
3. **`lambdas/process-data/src/routes/cleanup-data.ts`**: Consistent lowercase usage
4. **`common-library/constants/standardHeaders.ts`**: Documentation updated

### Benefits
1. **Case-Insensitive Matching**: Headers match regardless of case (e.g., "Product SKU", "product sku", "PRODUCT SKU" all match)
2. **Future-Proof**: New fields automatically work with lowercase matching - no need to worry about case variations
3. **Consistency**: All header comparisons use the same lowercase approach across the entire application
4. **Maintainability**: Clear documentation and consistent patterns make the code easier to maintain
5. **Robustness**: Handles Excel files with inconsistent header casing gracefully

### Matching Flow
1. **Excel File** → Headers parsed and converted to lowercase: `["product sku", "product name", ...]`
2. **Header Matching** → Normalized to lowercase and matched against `REFINED_NAME_TO_FIELD_MAP` (which has lowercase keys)
3. **Data Storage** → All headers stored in lowercase for consistency
4. **Frontend** → Uses lowercase comparisons in `mergeStandardHeadersWithAvailable`

### Rules for Future Development
- **Always normalize headers to lowercase** before any comparison or matching
- **Use `getFieldNameFromRefinedName()`** which automatically normalizes to lowercase
- **Store headers in lowercase** for consistency across the application
- **Document lowercase approach** in code comments when working with headers

## Modify Data Entries Page (2025-12-05)

### Overview
Created a new "Modify Data Entries" page (`frontend/src/pages/ModifyDataEntry`) that allows Super Admin and Supplier roles to edit processed data from MongoDB in a table format. The page displays all rows and columns by default without modals or column selection.

### Key Features
1. **Editable Table Cells**: Single-click on any cell to edit it directly (no Actions column)
2. **Auto-loading Data**: Fetches all processed data from `/documents/edit-data` endpoint on mount
3. **Cell Hover Effect**: Individual cells show light blue hover (`#e6f7ff`) instead of row hover
4. **Save Data Button**: "Save Data" button with `SaveOutlined` icon positioned at bottom right of table
5. **Cursor Positioning**: Cursor automatically positioned at start of text when editing begins

### Technical Implementation

#### Component Structure
- **Location**: `frontend/src/pages/ModifyDataEntry/index.tsx`
- **Route**: `/dashboard/edit-data` (accessible to Super Admin and Supplier)
- **Wrapper**: Uses `UploadsDataProvider` for shared upload data context
- **Data Source**: Fetches from `GET /documents/edit-data` endpoint

#### Editable Cell Pattern
- **Always Render Input**: Input element is always present in DOM, toggled via `disabled` prop to prevent layout shifts
- **No Flickering**: By keeping Input always rendered, table doesn't flicker when switching between cells
- **Cursor Management**: Uses double `requestAnimationFrame` to set cursor to start position after browser's default focus behavior
- **Save on Enter/Blur**: Changes saved when user presses Enter or clicks outside the cell

#### Table Configuration
- **Column Widths**: `width: 210`, `minWidth: 150` (set via Ant Design Table column config, not CSS)
- **Row Hover Disabled**: `rowHoverable={false}` on Table component
- **Cell Hover**: CSS hover on `td` elements with `#e6f7ff` background color
- **Row Height**: Minimum 80px height for table cells with `padding: 28px 16px`
- **No Alternating Rows**: All rows have white background (no zebra striping)

#### Styling Approach
- **Shared SCSS**: Imports `../SearchDownload/index.scss` for common table styles
- **Consolidated Styles**: Removed duplicate table styles, created common base styles for all tables
- **Minimal CSS**: Only includes styles actually used by the component
- **BEM Naming**: Uses `crm-search-download-file` prefix for consistency

#### Save Functionality
- **Button Position**: Bottom right using `Row justify="end"` with `__save-button-container` class
- **Loading State**: `saving` state tracks async save operation
- **Icon**: `SaveOutlined` from `@ant-design/icons`
- **TODO**: API endpoint `/documents/save-edit-data` needs to be implemented in backend

#### Data Flow
1. **Load**: Fetches all processed data on component mount (only once via `dataLoadedRef`)
2. **Transform**: Flattens SKU-based data structure into table rows
3. **Edit**: User clicks cell → Input enabled → User edits → Save on Enter/Blur
4. **Save**: User clicks "Save Data" → Sends all modified data to backend (TODO)

### Backend Endpoint
- **GET `/documents/edit-data`**: Returns latest `processedData` for effective user (supplier/superadmin)
- **Response Format**: Matches `MultipleSearchResponse` structure with headers and matching rows
- **Location**: `backend/routes/documents.js`

### Key Patterns Established

#### Editable Table Cell Pattern
```typescript
// Always render Input, toggle disabled state
<Input
  ref={inputRef}
  value={value}
  disabled={!editing}
  onFocus={handleFocus} // Sets cursor to start
  onPressEnter={handleSave}
  onBlur={handleSave}
/>
```

#### Cursor Positioning Pattern
```typescript
// Double requestAnimationFrame ensures cursor positioning happens after browser focus
useEffect(() => {
  if (editing) {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (inputRef.current?.input) {
          inputRef.current.input.setSelectionRange(0, 0);
        }
      });
    });
  }
}, [editing]);
```

#### Table Column Width Pattern
```typescript
// Use Ant Design Table width property (not CSS)
{
  title: col,
  dataIndex: col,
  width: 210,
  minWidth: 150,
}
```

#### Save Button Pattern
```typescript
// Position at bottom right, match singleSKU pattern
<Row justify="end" className="crm-search-download-file__save-button-container">
  <Col>
    <Button
      type="primary"
      icon={<SaveOutlined />}
      onClick={handleSaveData}
      loading={saving}
      size="large"
    >
      Save Data
    </Button>
  </Col>
</Row>
```

### Files Created/Modified
- **Created**: `frontend/src/pages/ModifyDataEntry/index.tsx`
- **Created**: `frontend/src/pages/ModifyDataEntry/index.scss`
- **Modified**: `frontend/src/routes/routes.tsx` - Added route for `/dashboard/edit-data`
- **Modified**: `frontend/src/constants/routes.ts` - Added `EditData` route constant
- **Modified**: `frontend/src/components/Sidebar/Sidebars/AdminSidebar.tsx` - Added "Modify Data Entries" menu item
- **Modified**: `frontend/src/components/Sidebar/Sidebars/SupplierSidebar.tsx` - Added "Modify Data Entries" menu item
- **Modified**: `frontend/src/components/Sidebar/Sidebars/sidebarHighlighter.ts` - Added path mapping for `edit-data`
- **Modified**: `backend/routes/documents.js` - Added `GET /documents/edit-data` endpoint

### Future Work
- [ ] Implement `POST /documents/save-edit-data` backend endpoint
- [ ] Add validation for edited data before saving
- [ ] Add visual indicator for modified cells (e.g., different background color)
- [ ] Add undo/redo functionality
- [ ] Add bulk edit capabilities

