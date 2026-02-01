# SearchDownload Page Context

_Last updated: 2025-11-28 (Download Full Extract Tab, Type Centralization, Context Optimization)_

## Page Structure

### Three-Tab Layout
**Location**: `/frontend/src/pages/SearchDownload/index.tsx`

1. **Single SKU Mode** - Search by single SKU, pivot table format
2. **Multiple SKU Mode** - Search by multiple SKUs, flat table format
3. **Download Full Extract** - Download all data from latest upload, flat table format

### Tab Switching Logic
- URL query parameter `?string=<SKUs>` determines active tab
- Multiple SKUs (comma-separated) → `multiple` tab
- Single SKU or empty → `single` tab
- Trailing commas are handled (removed before counting SKUs)

## Data Fetching Pattern

### Parent-Level Fetching
**Location**: `/frontend/src/pages/SearchDownload/index.tsx` - `SearchDownloadContent` component

**Pattern**: `useFetchUserUploads()` called once at parent level

**Benefits**:
- Single API call to `/api/data/specific-uploads` per page load
- Data shared via `UploadsDataContext` across all tabs
- Eliminates duplicate API calls when switching tabs

### Context Data Sharing
**Location**: `/frontend/src/pages/SearchDownload/common/UploadsDataContext.tsx`

**Shared Data**:
- `uploadsData: UploadData[]` - Upload metadata with column preferences
- `allSKUs: string[]` - All available SKUs for autocomplete
- `setUploadsData` / `setAllSKUs` - Setters for context updates

**Usage**: All tab components access shared data via `useUploadsData()` hook

## Type Definitions

### Centralized Types
**Location**: `/frontend/src/pages/SearchDownload/common/types.ts`

**ViewType**:
```typescript
export type ViewType = 'single' | 'multiple' | 'download-extract';
```

**Usage**: Imported in:
- `UploadsDataContext.ts` - Context type definitions
- `UploadsDataContext.tsx` - Context provider
- `useSaveSelectedView.ts` - Hook parameters
- `useColumnManagement.ts` - Hook parameters

**Benefits**: Single source of truth, type safety, easy to extend

## Single SKU Tab

### Endpoint and Response Shape
- Endpoint: `POST /api/data/filterItem` (body: `{ sku: string, userID: number }`)
- Returns per-upload entries with:
  - headers: { headersMapped, original[], standardizedHeaders[], structuredMapping<Record<string,{original,refined}>> }
  - matchingRows: Array<{ rowIndex: number, data: Record<string,string> }>

### UI Summary (Top Section)
- Uses the FIRST upload's FIRST matching row to display:
  - Product SKU
  - Product Name
  - Packaging Assembly ID

### Pivot Table Logic
**Location**: `frontend/src/pages/SearchDownload/singleSKU/index.tsx`

- **Axis**: Packaging Level only
- **Columns**:
  - First column label: Packaging Level
  - Then one column PER matching row (order preserved)
  - Header for each column = that row's Packaging Level
  - If consecutive columns share the same Packaging Level, show the label only on the first occurrence; subsequent duplicates use a blank header
- **Rows (values)**: All selected fields except the summary fields and the axis field (Packaging Level). For each row:
  - For each column (matching row), resolve the display value by:
    1) Find dataKey from structuredMapping by matching the refined field name
    2) Read row.data[dataKey]
    3) Fallback to '-' if missing

### Important Mappings
- **Summary fields** (never included in pivot rows):
  - Product SKU, Product Name, Packaging Assembly ID
- **Axis field** (not included as value row):
  - Packaging Level

### SKU Autocomplete
- Uses `allSKUs` from context (shared across tabs)
- No duplicate API calls for SKU list
- Filtered by search input with highlighting

### Excel Export
**Location**: `frontend/src/pages/SearchDownload/singleSKU/singleSKUExcelGenerator.ts`
- **Format**: Pivot table with summary section
- **File Name**: `RegSurance_SKU_data_export_YYYY-MM-DD.xlsx`

## Multiple SKU Tab

### Endpoint and Response Shape
- Endpoint: `POST /api/data/filterItem` (body: `{ skus: string[], userID: number }`)
- Returns: `MultipleSearchResponse` with `notFound` array and `summary` object

### Search Methods
1. **File Upload**: Excel file with SKUs in first column (first row ignored as headers)
2. **Manual Input**: Comma-separated SKU values (e.g., "001, 002, 003")

### Layout
- Side-by-side layout with "OR" divider (11-2-11 column span distribution)
- Mutual disabling: When one method is active, the other is disabled

### Table Format
- Flat table structure (not pivot)
- All rows from all matching SKUs
- Selected columns as headers

### Excel Export
**Location**: `frontend/src/pages/SearchDownload/multipleSKU/multipleSKUExcelGenerator.ts`
- **Format**: Flat table with all rows
- **File Name**: `RegSurance_Multiple_SKU_data_export_YYYY-MM-DD.xlsx`

## Download Full Extract Tab

### Overview
**Location**: `/frontend/src/pages/SearchDownload/downloadFullExtract/`

### Features
- **No SKU Search**: Only "Choose Fields" and "Download Excel" buttons
- **Auto-Load**: Automatically loads data from latest upload on mount
- **Default Columns**: Same defaults as Single/Multiple SKU tabs
- **Column Preferences**: Saved as `downloadExtractColumns` in MongoDB

### Backend Endpoint
- **Endpoint**: `GET /api/data/get-full-extract`
- **Returns**: All rows from latest upload (no SKU filtering)
- **Prevents Saving**: Does not save searches to recent searches

### Excel Export
**Location**: `frontend/src/pages/SearchDownload/downloadFullExtract/downloadFullExtractExcelGenerator.ts`
- **Format**: Uses multiple SKU Excel format (flat table structure)
- **Wrapper**: Converts `SearchResponseData` to `MultipleSearchResponse` format
- **File Name**: Uses multiple SKU generator naming convention

## Column Selection

### Column Selector Modal
**Location**: `/frontend/src/pages/SearchDownload/common/ColumnSelector.tsx`

### Features
- **Select All / Deselect All**: 
  - **Select All**: Selects all available columns (required + optional)
  - **Deselect All**: Deselects all optional columns, keeps only required columns
  - No tracking of previous selections - simple toggle behavior
- **Counter Display**: Shows "X of Y columns selected"
- **Required Columns**: Default columns cannot be deselected
- **State Management**: Tracks user selection and previous selection for restore

### Conditional Opening
- **Only Opens When**: `results.summary.found > 0` (for multiple SKU) or data available (for single SKU)
- **No Results**: Shows info message only, does not open modal

## Saved Views

### MongoDB Model
**Location**: `/common-library/models/mongo/selectedViews.ts`

**Fields**:
- `singleSKUSelectedColumns?: string[]` - Single SKU view preferences
- `multipleSKUSelectedColumns?: string[]` - Multiple SKU view preferences
- `downloadExtractColumns?: string[]` - Download extract view preferences

**Unique Index**: One view per upload per user (`userID + uploadId`)

### Backend API
**Location**: `/backend/routes/dataHandling.js`
- **Endpoint**: `POST /api/data/save-selected-view`
- **Parameters**: `uploadId`, `selectedColumns`, `viewType` ('single' | 'multiple' | 'download-extract')
- **Storage**: Stores columns in appropriate field based on `viewType`

### View Type Constants
**Location**: `/backend/routes/dataHandling.js`
```javascript
const VIEW_TYPE = {
  SINGLE: 'single',
  MULTIPLE: 'multiple',
  DOWNLOAD_EXTRACT: 'download-extract'
};
const VALID_VIEW_TYPES = Object.values(VIEW_TYPE);
```

## Excel Generator Organization

### Folder Structure Pattern
Each tab component has its own Excel generator file:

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

### Benefits
- Consistent structure across all tabs
- Easy to customize Excel format independently
- Cleaner imports and better code organization
- Matches project standards for component organization

## Recent Searches Prevention

### Logic
**Location**: `/backend/routes/dataHandling.js` - `POST /filterItem`

**Prevents Saving When**:
- `from === 'recent-searches'` - Request from recent searches page
- `from === VIEW_TYPE.DOWNLOAD_EXTRACT` - Request from download extract tab

**Implementation**:
```javascript
const isFromRecentSearches = from === 'recent-searches';
const isFromDownloadExtract = from === VIEW_TYPE.DOWNLOAD_EXTRACT;

if (!isFromRecentSearches && !isFromDownloadExtract) {
  // Save to recent searches
}
```

## Example Behavior

### Single SKU Pivot
- If matchingRows contains 4 rows and 2 are Secondary, 1 Tertiary, 1 Primary:
  - Columns → [Packaging Level | Secondary |  | Tertiary | Primary]
  - Each value row shows data per row/column; missing values become '-'.

### Multiple SKU Flat Table
- All rows from all matching SKUs displayed in flat table
- Selected columns as headers
- No pivot structure

### Download Full Extract
- All rows from latest upload
- No SKU filtering
- Flat table format (same as multiple SKU)
