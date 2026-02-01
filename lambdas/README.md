# Lambda Functions

This directory contains serverless lambda function that handle data cleaning task for Regsurance application.

## Structure

```
lambdas/
└── process-data/     # Unified lambda for data cleaning, processing and error reporting
```

## Functions

### Process Data Lambda (`process-data/`)

**Purpose**: Handles data cleaning, processing, and error reporting in a single unified workflow. This consolidated lambda reduces CPU usage by combining previously separate processes into one efficient operation.

**Input**:
```json
{
  "documentKey": "s3-file-key-name"
}
```

**Output** (with errors):
```json
{
  "status": "COMPLETED",
  "message": "Data processing completed with errors. Error report sent via email.",
  "errorsFound": 5
}
```

**Output** (no errors):
```json
{
  "status": "COMPLETED",
  "message": "Data processing completed successfully",
  "errorsFound": 0
}
```

**Workflow**:
1. **Data Cleaning** (Steps 0-6):
   - Fetches userID from PostgreSQL using documentKey
   - Downloads file from S3
   - Parses Excel file
   - Creates structured header mapping
   - Processes and cleans data row by row
   - Stores processed data in MongoDB with versioning

2. **Error Detection** (Steps 7-8):
   - Fetches stored processed data from MongoDB
   - Creates error mapping from processed data
   - Maps errors back to original Excel structure

3. **Conditional Email & Status Update** (Step 9):
   - **If errors found**: Sends error report email with Excel attachment, updates status to `COMPLETED`
   - **If no errors**: Sends data cleanup confirmation email, updates status to `COMPLETED`

**Dependencies**:
- `createHeaderMapping` - Header mapping logic
- `createStructuredHeaderMapping` - Structured mapping creation
- `columnRowMapping` - Row-by-row data processing
- `createErrorMappingFromProcessedData` - Error extraction and mapping
- `convertJSONToExcelBuffer` - Excel file generation for error reports
- `sendDataCleanupConfirmation` - Cleanup confirmation email service
- `sendErrorReportEmail` - Error report email service
- Dictionary files for spell checking and data validation

## Usage

The lambda function is called asynchronously from the main upload endpoint:

1. **File Upload**: Backend receives file and uploads to S3
2. **Trigger Lambda**: Backend triggers process-data lambda with documentKey
3. **Unified Processing**: Lambda handles both data cleaning and error reporting in one process
4. **Email Notification**: Appropriate email sent based on processing results

## API Endpoint

**POST** `/api/v1/process-data-cleanup`

**Request Body**:
```json
{
  "documentKey": "uploads/user-123/file-456.xlsx"
}
```

**Response**:
- Status: `COMPLETED` or `COMPLETED`
- Message: Descriptive status message
- errorsFound: Number of validation errors (if any)

## Status Flow

1. **PROCESSING** → Data cleaning in progress
2. **COMPLETED** → Data cleaning finished, stored in MongoDB (no errors)
3. **COMPLETED** → Error report generated and sent (errors found)

## Deployment

The lambda function can be deployed to AWS Lambda, Google Cloud Functions or other serverless platforms.

## Dependencies

- Node.js 22+
- ES6 modules support
- Required npm packages as specified in `package.json`
- MongoDB connection for processed data storage
- PostgreSQL connection for upload status tracking
- S3 access for file download
- Email service configuration for notifications

## Documentation

For detailed documentation, see:
- [Process Data Lambda README](./process-data/README.md)
- [API Reference](./process-data/docs/api-reference.md)
- [Error Processing](./process-data/docs/error-processing.md)
- [Data Processing](./process-data/docs/data-processing.md)
