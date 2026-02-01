# Data Processing Logic

## Overview
This document details the core data processing logic for the data-cleaner lambda, including the 34 field processors, cross-field logic, and data transformation pipeline.

## Processing Pipeline

### Step 1: File Download
```typescript
// Download file from S3
console.log('Downloading file from S3...');
tempFilePath = await downloadFileFromS3(documentKey);
console.log(`File downloaded to: ${tempFilePath}`);
```

### Step 2: Excel Parsing
```typescript
// Parse Excel file into structured data
console.log('Parsing Excel file...');
const { headers, data } = parseExcelFile(tempFilePath);
console.log(`Parsed ${data.length} rows...`);
```

### Step 3: Header Mapping
```typescript
// Create structured header mapping
console.log('Creating structured header mapping...');
const structuredHeaderMapping = createStructuredHeaderMapping(headers);

// Replace header values with standardized display names
console.log('Replacing header values with standardized display names...');
const standardizedHeaders = replaceHeaderValues(headers, createHeaderMapping(headers));
```

### Step 4: Row Processing
```typescript
// Process data row by row using 34 specialized processors
console.log('Processing data row by row...');
const processedData = await columnRowMapping({
  data,
  structuredMapping: structuredHeaderMapping
});
```

### Step 5: Data Storage
```typescript
// Store processed data in MongoDB
console.log('Storing processed data in MongoDB...');
const uploadData = {
  userID,
  documentKey,
  processingStatus: 'PROCESSING' as const,
  headers: {
    headersMapped: Object.keys(structuredHeaderMapping).length,
    original: headers,
    standardizedHeaders: standardizedHeaders,
    structuredMapping: structuredHeaderMapping
  },
  processedData: {
    recordsProcessed: data.length,
    original: data,
    processed: processedData
  }
};

await addDataToUploadCollection.create(uploadData);
```

### Step 6: Status Update
```typescript
// Update PostgreSQL status to COMPLETED (after email is sent)
await updatePostgresDBStatus.update(
  { processing_status: 'COMPLETED' },
  { where: { key_name: documentKey } }
);
```

### Step 7: Email Notification
```typescript
// Send email confirmation
console.log('Sending cleanup completion email...');
await sendDataCleanupConfirmation(
  GLOBAL_ENV.EMAIL.USER,
  data.length
);
```

## Field Processors

### Processor Structure
Each processor follows a consistent structure:

```typescript
export const processFieldName = async (
  rawValue: any,
  rowData: Record<string, any>,
  fieldName: string,
  displayName: string
): Promise<ProcessingResult> => {
  const result: ProcessingResult = {
    value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE,
    errors: [],
    warnings: [],
    info: []
  };

  // Processing logic here

  return result;
};
```

### Processing Result Interface
```typescript
interface ProcessingResult {
  value: any;
  errors: string[];
  warnings: string[];
  info: string[];
}
```

## Cross-Field Logic

### Material Category Extraction
```typescript
// Cross-field logic: if category is empty but subtype has hyphenated value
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
```

### Examples
- `material_category: "-"`, `material_subtype: "Paper-Rigid"` → `material_category: "Paper"`
- `material_category: "-"`, `material_subtype: "Glass-Flexible"` → `material_category: "Glass"`
- `material_category: "Metal"`, `material_subtype: "Paper-Rigid"` → `material_category: "Metal"` (no change)

## Dictionary Mappings

### Chemical Materials
```typescript
export const CHEMICAL_MAPPINGS = {
  'pe-ld': 'PE-LD',
  'ldpe': 'PE-LD',
  'hdpe': 'PE-HD',
  'pp': 'PP',
  'pet': 'PET',
  'pvc': 'PVC',
  'ps': 'PS',
  'abs': 'ABS',
  // ... 30+ chemical mappings
};
```

### Non-Chemical Materials
```typescript
export const MATERIAL_MAPPINGS = {
  'paper': 'Paper',
  'cardboard': 'Paper',
  'glass': 'Glass',
  'metal': 'Metal',
  'aluminium': 'Metal',
  'steel': 'Metal',
  'plastic': 'Plastic',
  // ... 15+ material mappings
};
```

### Country Mappings
```typescript
export const COUNTRY_MAPPINGS = {
  'germany': 'DE',
  'deu': 'DE',
  'de': 'DE',
  'made in germany': 'DE',
  'france': 'FR',
  'french': 'FR',
  'italy': 'IT',
  'italian': 'IT',
  // ... 50+ country mappings
};
```

## Data Transformation

### Header Standardization
```typescript
// Create header mapping
const createHeaderMapping = (headers: string[]) => {
  const mapping: Record<string, string> = {};
  
  headers.forEach(header => {
    const standardized = standardizeHeader(header);
    mapping[header] = standardized;
  });
  
  return mapping;
};
```

### Structured Mapping
```typescript
// Create structured header mapping
const createStructuredHeaderMapping = (headers: string[]) => {
  const structuredMapping: Record<string, { original: string; refined: string; }> = {};
  
  headers.forEach(header => {
    const refined = standardizeHeader(header);
    structuredMapping[refined.toLowerCase().replace(/\s+/g, '_')] = {
      original: header,
      refined: refined
    };
  });
  
  return structuredMapping;
};
```

### Row Processing
```typescript
// Process each row with column mapping
const columnRowMapping = async ({
  data,
  structuredMapping
}: {
  data: any[];
  structuredMapping: Record<string, { original: string; refined: string; }>;
}) => {
  const processedData = [];
  
  for (let i = 0; i < data.length; i++) {
    const row = data[i];
    const processedRow = {
      rowIndex: i,
      data: {},
      errors: [],
      warnings: [],
      info: []
    };
    
    // Process each field in the row
    for (const [key, mapping] of Object.entries(structuredMapping)) {
      const fieldName = mapping.original;
      const displayName = mapping.refined;
      const rawValue = row[fieldName];
      
      // Process field based on type
      const result = await processField(rawName, row, fieldName, displayName);
      
      processedRow.data[key] = result.value;
      processedRow.errors.push(...result.errors);
      processedRow.warnings.push(...result.warnings);
      processedRow.info.push(...result.info);
    }
    
    processedData.push(processedRow);
  }
  
  return processedData;
};
```

## Error Handling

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

### Error Types
- **Empty Fields**: Fields with missing values
- **Invalid Values**: Values that don't match expected format
- **Complex Text**: Text with additional information beyond expected format
- **Special Values**: Values treated as empty due to special characters

## Performance Optimization

### Batch Processing
```typescript
// Process rows in batches for large datasets
const BATCH_SIZE = 100;
const batches = [];
for (let i = 0; i < data.length; i += BATCH_SIZE) {
  batches.push(data.slice(i, i + BATCH_SIZE));
}

for (const batch of batches) {
  await processBatch(batch);
}
```

### Memory Management
```typescript
// Clean up temporary files
finally {
  if (tempFilePath) {
    deleteTempFile(tempFilePath);
  }
}
```

### Database Optimization
```typescript
// Use efficient database operations
await addDataToUploadCollection.create(uploadData);
await updatePostgresDBStatus.update(
  { processing_status: 'COMPLETED' },
  { where: { key_name: documentKey } }
);
```

## Debug Logging

### Processing Logs
```typescript
console.log('Received cleanup request:', req.body);
console.log(`Received request for documentKey: ${documentKey}`);
console.log('Fetching userID from PostgreSQL...');
console.log(`Found userID: ${userID} for documentKey: ${documentKey}`);
console.log('Downloading file from S3...');
console.log(`File downloaded to: ${tempFilePath}`);
console.log('Parsing Excel file...');
console.log(`Parsed ${data.length} rows...`);
console.log('Creating structured header mapping...');
console.log('Replacing header values with standardized display names...');
console.log('Processing data row by row...');
console.log('Storing processed data in MongoDB...');
console.log('Data stored successfully in MongoDB');
console.log('Marked upload as COMPLETE in PostgreSQL');
console.log('Sending cleanup completion email...');
console.log('Data cleaning completed successfully');
```

### Error Logging
```typescript
console.error('Error in data cleanup route:', error);
console.error('MongoDB connection failed:', error);
console.error('PostgreSQL connection failed:', error);
console.error('S3 download failed:', error);
console.error('Excel parsing failed:', error);
```

## Testing

### Unit Tests
- Test each processor with various input values
- Test cross-field logic with different scenarios
- Test dictionary mappings with sample data
- Test error handling and edge cases

### Integration Tests
- Test with real Excel files
- Test database operations
- Test S3 file operations
- Test email sending

### Performance Tests
- Test with large datasets
- Test memory usage
- Test processing speed
- Test database performance

## Future Enhancements

### Additional Processors
- Add more specialized processors
- Implement custom processor logic
- Add processor configuration
- Support processor plugins

### Advanced Logic
- Implement more cross-field logic
- Add data validation rules
- Support custom transformations
- Add data quality metrics

### Performance Improvements
- Implement parallel processing
- Add caching mechanisms
- Optimize database operations
- Improve memory usage
