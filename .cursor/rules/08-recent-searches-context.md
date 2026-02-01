# Recent Searches Feature Context

## Overview
The Recent Searches feature allows users (VIEWER and SUPPLIER roles) to view and quickly access their 5 most recent searches from the Search & Download page. This feature provides a convenient way to re-run previous searches without manually entering SKUs again.

## Database Schema

### PostgreSQL Model: `recent_searches`
**Location**: `common-library/models/postgres/recentSearches.ts`

**Table Structure**:
- `id` (BIGINT, Primary Key, Auto Increment)
- `user_id` (BIGINT, Foreign Key to `users.id`, CASCADE on update/delete)
- `search_type` (ENUM: 'SINGLE' | 'MULTIPLE')
- `search_string` (TEXT) - The actual search string (SKU or comma-separated SKUs)
- `created_at` (DATE, Default: NOW)
- `updated_at` (DATE, Default: NOW)

**Indexes**:
- `user_id` - For fast user-specific queries
- `created_at` - For FIFO ordering
- Composite: `(user_id, created_at)` - For optimized user queries with ordering

### Migration
**File**: `backend/migrations/20251127000000-create-recent-searches.cjs`
- Creates the `recent_searches` table
- Creates the ENUM type `enum_recent_searches_search_type`
- Adds indexes for performance
- Includes idempotent check (skips if table exists)

## Backend Implementation

### Constants
**Location**: `common-library/constants/skuTypes.ts`
```typescript
export const SKU_SEARCH_TYPE = {
  SINGLE: 'SINGLE',
  MULTIPLE: 'MULTIPLE',
} as const;
```

### API Endpoints

#### POST `/api/data/filterItem` (Modified)
**File**: `backend/routes/dataHandling.js`

**Recent Searches Logic**:
- Checks for `from` parameter in request body
- If `from === 'recent-searches'`, skips saving to prevent infinite loop
- Otherwise, saves search with FIFO logic:
  1. Determines search type: `SKU_SEARCH_TYPE.SINGLE` or `SKU_SEARCH_TYPE.MULTIPLE`
  2. Creates search string from SKU list
  3. Checks existing searches (max 5 per user)
  4. If 5 exist, deletes oldest (FIFO)
  5. Creates new search record

**Key Code**:
```javascript
const { sku, skus, from } = req.body;
const isFromRecentSearches = from === 'recent-searches';

if (!isFromRecentSearches && authenticatedUserId) {
  const searchType = skus && Array.isArray(skus) 
    ? SKU_SEARCH_TYPE.MULTIPLE 
    : SKU_SEARCH_TYPE.SINGLE;
  // FIFO logic...
}
```

#### GET `/api/data/recent-searches`
**File**: `backend/routes/dataHandling.js`

**Purpose**: Fetch user's 5 most recent searches
**Authentication**: Required (`requireAuth` middleware)
**Response**: 
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "user_id": 1,
      "search_type": "MULTIPLE",
      "search_string": "001, 002, 003",
      "created_at": "2025-11-27T16:00:00.000Z",
      "updated_at": "2025-11-27T16:00:00.000Z"
    }
  ]
}
```

**Ordering**: Most recent first (`ORDER BY created_at DESC`)

## Frontend Implementation

### Recent Searches Page
**Location**: `frontend/src/pages/RecentSearches/index.tsx`

**Features**:
- Fetches recent searches on component mount
- Displays in Ant Design Table
- Search strings are hyperlinks that open Search & Download in new tab
- Links include query parameters: `?string=<search_string>&from=recent-searches`

**Table Columns**:
- Search String (hyperlink)
- Search Type (Single SKU / Multiple SKUs)
- Created At (formatted date)

**Styling**: Matches SearchDownload table styling (BEM pattern: `crm-recent-searches__*`)

### Search & Download Integration

#### Tab Auto-Selection
**Location**: `frontend/src/pages/SearchDownload/index.tsx`

**Logic**:
- Detects search string from query parameter
- Removes trailing commas before checking
- Counts actual SKUs (split by comma, filter empty)
- Switches to appropriate tab:
  - Single SKU tab: 1 SKU
  - Multiple SKU tab: 2+ SKUs

**Code**:
```typescript
const cleanedString = searchString.trim().replace(/,$/, '');
const skuList = cleanedString.split(',').map(s => s.trim()).filter(s => s.length > 0);
const isMultipleSKU = skuList.length > 1;
setActiveTab(isMultipleSKU ? 'multiple' : 'single');
```

#### Single SKU Component
**Location**: `frontend/src/pages/SearchDownload/singleSKU/index.tsx`

**Query Parameter Handling**:
- Reads `string` and `from` query parameters
- Only processes if search string does NOT contain comma (single SKU)
- Uses `queryProcessedRef` to prevent duplicate searches
- Sets search value and triggers search
- Passes `fromRecentSearches` flag to `handleSearch`

**Notification Behavior**:
- Shows notifications once (queryProcessedRef prevents duplicates)
- Modal only opens if no saved view exists (when coming from recent searches)

#### Multiple SKU Component
**Location**: `frontend/src/pages/SearchDownload/multipleSKU/index.tsx`

**Query Parameter Handling**:
- Reads `string` and `from` query parameters
- Only processes if search string DOES contain comma (multiple SKUs)
- Uses `queryProcessedRef` to prevent duplicate searches
- Parses comma-separated SKUs
- Filters to numeric only (removes non-numeric characters)
- Sets manual input and triggers search
- Passes `fromRecentSearches` flag to `handleManualSearchWithSKUs`

**Input Validation**:
- Input field only accepts numeric characters and commas
- Regex: `/[^0-9,]/g` filters out invalid characters

**Notification Behavior**:
- Shows notifications once (queryProcessedRef prevents duplicates)
- Modal only opens if no saved view exists (when coming from recent searches)

### Sidebar Integration

#### Menu Items
**Locations**:
- `frontend/src/components/Sidebar/Sidebars/UserSidebar.tsx` (VIEWER role)
- `frontend/src/components/Sidebar/Sidebars/SupplierSidebar.tsx` (SUPPLIER role)

**Menu Item**:
- Label: "Recent Searches"
- Icon: `HistoryOutlined`
- Route: `PATH_DASHBOARD.RecentSearches` (`/dashboard/recent-searches`)
- Key: `"recent-searches"`

#### Sidebar Highlighting
**Location**: `frontend/src/components/Sidebar/Sidebars/sidebarHighlighter.ts`

**Mapping**:
```typescript
[PATH_DASHBOARD.RecentSearches.replace(/^\/+|\/+$/g, '')]: 'recent-searches'
```

### Routes Configuration

#### Route Definition
**Location**: `frontend/src/routes/routes.tsx`
```typescript
{ path: "recent-searches", element: <RecentSearches /> }
```

#### Route Constants
**Location**: `frontend/src/constants/routes.ts`
```typescript
RecentSearches: path(ROOTS_DASHBOARD, "/recent-searches")
```

## Key Patterns & Best Practices

### FIFO Logic
- Maintains exactly 5 searches per user
- When 6th search comes in, oldest is deleted
- Implementation: Query oldest 5, delete first if count >= 5, then create new

### Preventing Infinite Loops
- `from=recent-searches` query parameter identifies navigated searches
- Backend skips saving when `from === 'recent-searches'`
- Prevents search from being saved when user clicks link from Recent Searches page

### Duplicate Search Prevention
- `queryProcessedRef` tracks processed queries
- Uses unique key: `${searchString}-${fromRecentSearches}`
- Prevents same search from running multiple times on re-renders

### Tab Detection Logic
- Handles edge cases:
  - Trailing commas: `"001,"` → Single SKU
  - Multiple SKUs: `"001,002"` → Multiple SKU
  - Single SKU: `"001"` → Single SKU
- Cleans string before counting SKUs

### Notification Consistency
- Notifications show once per search (manual or navigated)
- Modal behavior respects saved views:
  - If saved view exists: No modal, just apply view
  - If no saved view: Show modal for column selection

### Constants Usage
- All SKU search types use `SKU_SEARCH_TYPE` constant
- No hardcoded 'SINGLE' or 'MULTIPLE' strings
- Centralized in `common-library/constants/skuTypes.ts`

## Files Modified/Created

### Backend
- ✅ `common-library/models/postgres/recentSearches.ts` (Created)
- ✅ `common-library/models/postgres/index.ts` (Modified - Export)
- ✅ `backend/migrations/20251127000000-create-recent-searches.cjs` (Created)
- ✅ `backend/orm.ts` (Modified - Model integration)
- ✅ `backend/routes/dataHandling.js` (Modified - Save & Fetch endpoints)
- ✅ `common-library/constants/skuTypes.ts` (Created)
- ✅ `common-library/constants/index.ts` (Modified - Export)

### Frontend
- ✅ `frontend/src/pages/RecentSearches/index.tsx` (Created)
- ✅ `frontend/src/pages/RecentSearches/index.scss` (Created)
- ✅ `frontend/src/pages/SearchDownload/index.tsx` (Modified - Tab auto-selection)
- ✅ `frontend/src/pages/SearchDownload/singleSKU/index.tsx` (Modified - Query param handling)
- ✅ `frontend/src/pages/SearchDownload/multipleSKU/index.tsx` (Modified - Query param handling, input validation)
- ✅ `frontend/src/routes/routes.tsx` (Modified - Route definition)
- ✅ `frontend/src/constants/routes.ts` (Modified - Route constant)
- ✅ `frontend/src/components/Sidebar/Sidebars/UserSidebar.tsx` (Modified - Menu item)
- ✅ `frontend/src/components/Sidebar/Sidebars/SupplierSidebar.tsx` (Modified - Menu item)
- ✅ `frontend/src/components/Sidebar/Sidebars/sidebarHighlighter.ts` (Modified - Highlight mapping)

## Testing Checklist

- [x] Recent searches saved correctly (FIFO logic)
- [x] Recent searches fetched correctly (most recent first)
- [x] Links open in new tab
- [x] Correct tab selected based on search type
- [x] Single SKU searches go to Single SKU tab
- [x] Multiple SKU searches go to Multiple SKU tab
- [x] Trailing comma handling works correctly
- [x] No duplicate searches saved when clicking links
- [x] No duplicate notifications shown
- [x] Modal respects saved views when navigating from links
- [x] Input validation works (numeric and comma only)
- [x] Sidebar highlighting works on page refresh

## Future Enhancements

- Consider adding search deletion functionality
- Add search count indicator (e.g., "3 of 5 searches")
- Add search date/time formatting improvements
- Consider adding search favorites/bookmarks
- Add ability to rename searches

