# Error Processing Documentation

## Overview
The process-data lambda now handles both data cleaning and error reporting in a single unified process. After data cleaning is completed, the system automatically checks for validation errors and conditionally sends appropriate email notifications.

## Error Processing Flow

### Integrated Workflow
1. **Data Cleaning** (Steps 0-6): Clean and process uploaded Excel data
2. **Error Detection** (Step 7-8): Fetch processed data and create error mapping
3. **Conditional Email** (Step 9): Send appropriate email based on error status

### Step-by-Step Process

#### Step 7: Fetch Stored Data
After data is cleaned and stored in MongoDB, the system fetches the stored record:
```typescript
const mongoRecord = await addDataToUploadCollection.findOne({
  userID: userID,
  documentKey: documentKey
});
```

#### Step 8: Create Error Mapping
Errors are extracted from the processed data using `createErrorMappingFromProcessedData`:
```typescript
const errors = await createErrorMappingFromProcessedData(mongoRecord);
```

This function:
- Extracts errors from processed data rows
- Maps processed field names back to original Excel column names
- Creates structured error objects with Row, SKU, Column Name, and Status

#### Step 9: Conditional Email & Status Update

**If Errors Found:**
- Sends error report email with Excel attachment
- Updates PostgreSQL status to `COMPLETED`
- Updates MongoDB status to `COMPLETED`

**If No Errors:**
- Sends data cleanup confirmation email
- Updates PostgreSQL status to `COMPLETED`
- Updates MongoDB status to `COMPLETED`

## Error Mapping Function

### `createErrorMappingFromProcessedData`

**Purpose**: Maps processed data errors back to original Excel structure

**Input**: MongoDB record with processed data
```typescript
{
  processedData: {
    original: Array<Object>,      // Original Excel rows
    processed: {
      data: Array<ProcessedRow>   // Processed rows with errors
    }
  },
  headers: {
    structuredMapping: Object     // Field name mappings
  }
}
```

**Output**: Array of error objects
```typescript
[
  {
    Row: number,                  // Original row number (1-based)
    SKU: string,                  // SKU from original data
    'Column Name': string,        // Original Excel column name
    Status: 'Missing / Not Available'
  }
]
```

### Error Pattern Matching

The function uses multiple regex patterns to extract field names from error messages:

1. **Pattern 1**: `/^([^:]+):/` - Standard "Field: message" format
2. **Pattern 2**: `/^([^:]+) is empty/` - Empty field errors
3. **Pattern 3**: `/^([^:]+) treated as empty/` - Special value errors
4. **Pattern 4**: `/^([^:]+) contains complex text/` - Complex text errors

### Field Name Mapping

The function maps processed field names back to original Excel column names using `structuredMapping`:

```typescript
// Find original field name from structured mapping
for (const [key, mapping] of Object.entries(structuredMapping)) {
  if (mapping.refined === fieldName) {
    originalFieldName = mapping.original;
    break;
  }
}
```

## Excel Buffer Conversion

### `convertJSONToExcelBuffer`

**Purpose**: Converts error JSON array to Excel buffer for email attachment

**Features**:
- Bold header row
- Blank separator row between header and data
- Left-aligned cells
- Dynamic column widths
- Text format for Row column

**Output**: Excel buffer ready for email attachment

## Status Flow

1. **PROCESSING** → Data cleaning in progress (MongoDB: set when lambda starts)
2. **COMPLETED** → Email sent (error report or confirmation) - final success state
3. **FAILED** → If any step fails during processing

## Email Templates

### Error Report Email
- **Trigger**: Errors found in processed data
- **Content**: Excel attachment with error details
- **Template**: `errorReportService.ts` from common-library

### Data Cleanup Confirmation Email
- **Trigger**: No errors found
- **Content**: Confirmation message with record count
- **Template**: `dataCleanupConfirmation.ts` from common-library

## API Response

### Success Response (with errors)
```json
{
  "status": "COMPLETED",
  "message": "Data processing completed with errors. Error report sent via email.",
  "errorsFound": 5
}
```

### Success Response (no errors)
```json
{
  "status": "COMPLETED",
  "message": "Data processing completed successfully",
  "errorsFound": 0
}
```

## Error Handling

If the MongoDB record cannot be retrieved after data cleaning:
```json
{
  "error": "Failed to retrieve stored data from MongoDB",
  "success": false
}
```

## Integration Points

- **MongoDB**: Stores processed data with error information
- **PostgreSQL**: Tracks upload status
- **Email Service**: Sends error reports or confirmations
- **S3**: Original file storage (for reference)

## Best Practices

1. **Error Detection**: Always check for errors after data processing
2. **Status Consistency**: Update both PostgreSQL and MongoDB status together
3. **Email Timing**: Only send emails after data is fully processed
4. **Error Formatting**: Ensure error objects match expected Excel structure
5. **Field Mapping**: Always use structuredMapping to map field names correctly

