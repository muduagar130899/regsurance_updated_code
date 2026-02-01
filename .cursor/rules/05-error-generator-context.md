# Error Generator Lambda Context

## Overview
The error-generator lambda processes MongoDB data to create comprehensive error reports by mapping processed data errors back to original Excel structure.

## Architecture

### Database Integration
- **MongoDB**: Fetches processed data using `userID` and `documentKey`
- **PostgreSQL**: Updates status to `COMPLETED` after error report generation
- **Dual Status Tracking**: Both databases maintain consistent status

### Error Processing Flow
1. **Fetch Processed Data**: Retrieves data from MongoDB using `addDataToUploadCollection`
2. **Error Mapping**: Maps processed data errors back to original Excel structure
3. **Field Mapping**: Converts processed field names to original field names using `structuredMapping`
4. **Error Extraction**: Uses multiple regex patterns to extract field names from error messages
5. **Email Generation**: Creates Excel attachment and sends error report
6. **Status Update**: Updates both PostgreSQL and MongoDB to `COMPLETED`

## Key Components

### Error Mapping Function
```typescript
const createErrorMappingFromProcessedData = async (mongoRecord: any) => {
  // Processes errors from MongoDB processed data
  // Maps field names using structuredMapping
  // Creates error objects with Row, SKU, Field, Value, Issue
}
```

### Error Pattern Matching
- **Pattern 1**: `/^([^:]+):/` - Standard field:value format
- **Pattern 2**: `/^([^:]+) is empty/` - Empty field errors
- **Pattern 3**: `/^([^:]+) treated as empty/` - Special value errors
- **Pattern 4**: `/^([^:]+) contains complex text/` - Complex text errors

### Status Flow
1. **PROCESSING** → File uploaded to S3, Data cleaning in progress
2. **COMPLETED** → Data cleaning finished, stored in MongoDB
3. **COMPLETED** → Error report generated and sent via email
4. **FAILED** → If any step fails

## Data Structure

### MongoDB Record Structure
```typescript
{
  userID: number,
  documentKey: string,
  processingStatus: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'COMPLETED',
  headers: {
    headersMapped: number,
    original: string[],
    standardizedHeaders: string[],
    structuredMapping: Record<string, { original: string; refined: string; }>
  },
  processedData: {
    recordsProcessed: number,
    original: any[],
    processed: {
      processed: boolean,
      data: Array<{
        rowIndex: number,
        data: Record<string, any>,
        errors: string[],
        warnings: string[],
        info: string[]
      }>
    }
  }
}
```

### Error Object Structure
```typescript
{
  Row: number,                    // Original row number (1-based)
  SKU: string,                    // SKU from original data
  'Column Name': string,          // Original field name
  Status: 'Missing / Not Available',
  Criticality: 'CRITICAL' | 'NON CRITICAL'  // NEW: Criticality classification
}
```

**Criticality Column**:
- Added to error mapping to identify critical vs non-critical fields
- Uses `isCriticalColumn()` helper from `common-library/constants/criticalColumns.ts`
- **Field Name Matching**: The function handles both display names (e.g., "Components Count (per assembly)") and refined field names (e.g., "components_count")
- **Normalization**: Both input and critical column names are normalized to lowercase and trimmed for comparison
- **Implementation**: Checks both `displayName` and `fieldName` properties from `CRITICAL_COLUMNS` array
- **Critical Fields**: 10 critical fields defined: `components_count`, `material_category`, `material_subtype`, `component_weight_g`, `weight_unit`, `packaging_level`, `is_flexible_plastic`, `component_colour`, `pcr_content_pct`, `recycled_content_cert_en15343`
- Critical fields are required for EPR and PPT reporting
- Helps prioritize data validation issues in error reports
- **Error Message Format**: Field names extracted from error messages are display names (e.g., "Components Count (per assembly)"), which are then matched against critical columns

## Middleware
- **Authorization**: Validates `Authorization: Bearer <token>` header
- **Bypass Options**: `X-ACCESS-LAYER: SUPER_USER` or `X-TRIGGERED: EVENT_BRIDGE`
- **Error Handling**: Consistent 401 errors with clear messages

## API Endpoints

### Error Generator Lambda
- **POST `/api/v1/generate-error-report`**: Generates error reports from processed data
  - **Body**: `{ documentKey: string }`
  - **Response**: `{ errors: ErrorObject[] }`

### Process Data Lambda (cleanup-data.ts)
- **POST `/process-data-cleanup`**: Processes and cleans data, generates error reports
  - **Body**: `{ documentKey: string }`
  - **Flow**:
    1. Fetches userID and supplier email from PostgreSQL using `documentKey`
    2. Downloads file from S3
    3. Parses Excel file
    4. Creates header mapping and structured mapping
    5. Processes data rows with column-row mapping
    6. Creates error mapping from processed data using `createErrorMappingFromProcessedData()`
    7. If errors found: Generates Excel report and sends via `sendErrorReportEmail()` (line 161-165)
    8. Updates status to `COMPLETED` in both PostgreSQL and MongoDB (lines 168-175)
    9. If no errors: Sends cleanup confirmation email via `sendDataCleanupConfirmation()` (line 180-183)
  - **Error Report**: Includes criticality column for each error (CRITICAL/NON CRITICAL)

## Dependencies
- **@common-library**: MongoDB/PostgreSQL models, email service, S3 utilities
- **helpers**: Excel conversion utilities
- **express**: Web framework
- **mongoose**: MongoDB ODM
- **sequelize**: PostgreSQL ORM

## Error Types Processed
- **Empty Fields**: Fields with missing values
- **Invalid Values**: Values that don't match expected format
- **Complex Text**: Text with additional information beyond expected format
- **Special Values**: Values treated as empty due to special characters

## File Structure
```
lambdas/error-generator/
├── src/
│   ├── routes/
│   │   └── error-report.ts    # Main error processing logic
│   ├── middlewares/
│   │   ├── validateAuthorization.ts
│   │   └── index.ts
│   └── index.ts               # Express app setup
├── docs/
│   └── error-processing.md    # Detailed documentation
└── dist/                      # Built files
```

## Key Features
- **MongoDB Integration**: Direct connection to MongoDB for processed data
- **Field Mapping**: Converts processed field names to original Excel field names
- **Comprehensive Error Extraction**: Captures all validation errors from processed data
- **Excel Report Generation**: Creates Excel files with error details
- **Email Integration**: Sends error reports via email
- **Status Tracking**: Updates both PostgreSQL and MongoDB status
- **Authorization**: Secure API endpoints with token validation
