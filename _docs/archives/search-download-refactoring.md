# SearchDownload Page Refactoring - November 6, 2025

## Overview
Refactored the `SearchDownload` page to support both single and multiple SKU searches with improved code organization, shared state management, and consistent UI/UX.

## Major Changes

### 1. Component Structure Reorganization

#### Created New Folder Structure
- **`/frontend/src/pages/SearchDownload/singleSKU/`**
  - `index.tsx` - Single SKU search, view, and download component
  - `singleSKUExcelGenerator.ts` - Excel export utility for single SKU

- **`/frontend/src/pages/SearchDownload/multipleSKU/`**
  - `index.tsx` - Multiple SKU Excel upload, processing, and display component
  - `multipleSKUExcelGenerator.ts` - Excel export utility for multiple SKU

- **`/frontend/src/pages/SearchDownload/common/`**
  - `types.ts` - Shared TypeScript interfaces and constants
  - `ColumnSelector.tsx` - Reusable column selection modal component
  - `UploadsDataContext.tsx` - React Context for shared uploads data state
  - `useFetchUserUploads.ts` - Custom hook for fetching user uploads
  - `useSaveSelectedView.ts` - Custom hook for saving selected column views
  - `useColumnManagement.ts` - Custom hook for column management logic (created but not fully integrated)

#### Main Component
- **`/frontend/src/pages/SearchDownload/index.tsx`**
  - Uses Ant Design `Tabs` to switch between Single SKU and Multiple SKU modes
  - Wraps children with `UploadsDataProvider` for shared state

### 2. Multiple SKU Functionality

#### Excel File Processing
- Accepts `.xlsx` and `.xls` files via drag-and-drop or file picker
- Extracts SKUs from first column, ignoring first row (headers)
- Applies regex `/[^0-9]/g` to keep only numeric characters (matching backend `dictionaryMapping.ts`)
- Deduplicates SKUs before sending to backend
- Calls `/api/data/filterItem` with array of unique SKUs

#### Backend API Updates
- **`/backend/routes/dataHandling.js`**
  - Updated `/filterItem` endpoint to accept both single `sku` and array `skus`
  - Returns structured response with:
    - `data`: Array of found results
    - `notFound`: Array of SKUs not found
    - `summary`: Statistics (total, found, notFound)
  - Maintains backward compatibility for single SKU requests

#### UI Features
- **Search Summary Table**: Displays Total SKUs, Found, and Not Found in table format
- **Info Icons**: Clickable info icons next to Found/Not Found counts to view detailed lists in modals
- **Data Table**: 
  - Displays all matching rows from all SKUs in tabular format
  - Fixed SKU column on the left
  - Respects user-selected columns (saved views)
  - "Show More" functionality for vertical pagination (increments by 30 rows)
  - Horizontal scrolling enabled
- **Column Selection**: Shared `ColumnSelector` component with real-time sync across modes
- **Download Excel**: Generates Excel file with proper column widths based on content

### 3. Shared State Management

#### UploadsDataContext
- React Context API for sharing `uploadsData` and `selectedView` across components
- Provides `updateUploadView` function to update selected views
- Ensures real-time synchronization when column selections are saved in either mode

#### Real-time Column Sync
- When a view is saved in Single SKU mode, Multiple SKU mode updates automatically
- When a view is saved in Multiple SKU mode, Single SKU mode updates automatically
- Uses `useEffect` hooks with proper dependency management to prevent infinite loops

### 4. Code Quality Improvements

#### Removed Code Smells
- Removed all `console.log()` and `console.error()` statements
- Removed unused variables and imports
- Fixed TypeScript type errors
- Removed unused `err` parameters in catch blocks

#### Moved Inline Styles to SCSS
- All inline styles moved to `index.scss` using BEM pattern
- Consistent class naming: `crm-search-download-file__*`
- Proper nesting and organization

#### Replaced Legacy Patterns
- Replaced `div` elements with Ant Design components (`Row`, `Col`, `Card`, `Space`, `Fragment`)
- Only use `div` when absolutely necessary (CSS scoping, overflow behavior)
- Consistent use of Ant Design `Row`/`Col` with `gutter` prop for spacing

### 5. Excel Export Improvements

#### Multiple SKU Excel Generator
- Removed summary table (Total SKUs, Found, Not Found) - starts directly with data
- Dynamic column width calculation:
  - Minimum width: 25 points
  - Calculates maximum text length per column (including headers)
  - Adds extra padding (15 chars) for bold headers
  - Adds standard padding (8 chars) for data
  - Uses the larger of header width or data width
  - Ensures all column headings are fully visible

#### Styling
- Consistent with single SKU Excel export
- Bold headers (16px font)
- Regular data (14px font)
- Black borders on all cells
- Proper alignment and vertical centering

### 6. UI/UX Enhancements

#### Buttons and Icons
- "Choose Fields" button: `FilterOutlined` icon + text (in both modes)
- "Download Excel Sheet" button: `DownloadOutlined` icon + text (multiple SKU mode)
- Info icons next to Found/Not Found counts for detailed views

#### Modals
- SKUs Found modal: Displays all found SKUs in scrollable list
- SKUs Not Found modal: Displays all not found SKUs in scrollable list
- Replaces space-consuming card sections below summary table

#### File Upload
- Delete button disabled during file processing
- File removal resets all search results and related state
- Proper validation and error handling

### 7. Type Safety

#### Shared Types
- `UploadHeaders` - Header structure interface
- `MatchingRow` - Row data interface
- `SearchResultItem` - Single search result interface
- `SearchResponseData` - Single SKU response interface
- `MultipleSearchResponse` - Multiple SKU response interface
- `DEFAULT_COLUMN_FIELDS` - Constant array of default column fields

## File Structure

```
frontend/src/pages/SearchDownload/
├── index.tsx                          # Main component with Tabs
├── index.scss                         # Shared styles (BEM pattern)
├── singleSKU/
│   ├── index.tsx                      # Single SKU component
│   └── singleSKUExcelGenerator.ts     # Single SKU Excel export
├── multipleSKU/
│   ├── index.tsx                      # Multiple SKU component
│   └── multipleSKUExcelGenerator.ts   # Multiple SKU Excel export
└── common/
    ├── types.ts                       # Shared TypeScript types
    ├── ColumnSelector.tsx             # Reusable column selector
    ├── UploadsDataContext.tsx         # Shared state context
    ├── useFetchUserUploads.ts         # Fetch uploads hook
    ├── useSaveSelectedView.ts         # Save view hook
    └── useColumnManagement.ts         # Column management hook
```

## Key Features

1. **Dual Mode Support**: Single SKU and Multiple SKU modes via tabs
2. **Shared State**: Real-time synchronization of column selections across modes
3. **Excel Processing**: Upload, process, and export Excel files with SKU lists
4. **Consistent UI**: Matching table styles, headers, and layouts
5. **Optimized Code**: Common components, hooks, and utilities
6. **Type Safety**: Comprehensive TypeScript interfaces
7. **Responsive Design**: Proper spacing, scrolling, and layout

## Technical Details

### Column Selection Logic
- Selected columns are sorted to match the order in the header array
- Default columns (required fields) are always included and disabled
- Saved views are loaded and applied automatically
- Real-time updates via shared context

### Excel Column Width Calculation
- Tracks maximum text length per column (including headers)
- Separate calculation for headers (bold, larger font) and data
- Minimum width: 25 points
- Header padding: 15 characters
- Data padding: 8 characters
- Uses the larger of header width or data width

### State Management
- `UploadsDataContext` provides shared state
- `useFetchUserUploads` fetches uploads on mount
- `useSaveSelectedView` handles saving column views
- Prevents duplicate fetches and infinite loops

## Backend Changes

### `/api/data/filterItem` Endpoint
- Accepts `sku` (string) or `skus` (array)
- Processes each SKU with numeric-only regex
- Returns structured response for multiple SKUs
- Maintains backward compatibility for single SKU

## Testing Considerations

- Test file upload with various Excel formats
- Test SKU extraction and deduplication
- Test column selection and saving
- Test real-time sync between modes
- Test Excel export with various column combinations
- Test "Show More" pagination
- Test modal displays for found/not found SKUs

