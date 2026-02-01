# RegSurance Data Processing Logic & Patterns

## Core Processing Architecture

### Data Flow Pipeline
1. **Excel File Upload** → S3 Storage
2. **File Download** → Lambda Processing
3. **Header Mapping** → Standardized Field Names
4. **Row Processing** → Column-by-Column Processing
5. **Cross-Field Logic** → Material Category Extraction
6. **Data Validation** → Error/Warning Collection
7. **Result Aggregation** → Structured Output

### Header Mapping System (Updated 2025-01-XX)

#### Client Upload Format
**New Process**: Clients upload Excel sheets with headers already in refined (display) format. System matches directly against `FIELD_DISPLAY_NAME_MAP`.

**Key Changes**:
- No original header mapping needed (`SOURCE_HEADER_TO_FIELD_MAP` removed)
- Direct matching against refined names (case-insensitive, trimmed)
- Blank headers are skipped entirely
- Unmatched headers are skipped (no warnings)

#### Refined Name to Backend Field Mapping
**Location**: `common-library/constants/standardHeaders.ts`

```typescript
export const REFINED_NAME_TO_FIELD_MAP: Readonly<Record<string, string>> = {
  'SKU Code': 'product_sku',
  'Product Name': 'product_name',
  'Material General': 'material_category',
  'Material Detail': 'material_subtype',
  // ... all 47 field mappings
};

export const getFieldNameFromRefinedName = (refinedName: string): string | undefined => {
  const normalized = refinedName.toLowerCase().trim();
  return REFINED_NAME_TO_FIELD_MAP[normalized];
};
```

#### Structured Header Mapping
```typescript
interface StructuredHeaderMapping {
  [backendFieldName: string]: {
    original: string;    // Lowercase refined name (e.g., "sku code")
    refined: string;     // Lowercase refined name (same as original)
  };
}
```

**Note**: Both `original` and `refined` are stored in lowercase for consistency. The `original` field now contains the refined name (not the original client header) since clients upload with refined headers.

#### Blank Header Handling
**Location**: `lambdas/process-data/src/helpers/headerMapping.ts`

```typescript
const isBlankHeader = (header: string): boolean => {
  if (!header || header === null || header === undefined) return true;
  const trimmed = String(header).trim();
  if (trimmed === '') return true;
  // Check if contains any alphanumeric characters
  return !/[a-zA-Z0-9]/.test(trimmed);
};
```

**Behavior**: Blank headers and their corresponding data columns are filtered out before processing.

## Processor Architecture

### Standard Processor Pattern
```typescript
export const processFieldName = (rawValue: any, fieldName: string): ProcessResult => {
  const errors: string[] = [];
  const warnings: string[] = [];
  const info: string[] = [];

  // 1. Empty value validation
  if (rawValue === undefined || rawValue === null || rawValue === '') {
    errors.push(EMPTY_VALUE_CONFIG.MESSAGES.EMPTY(fieldName));
    return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
  }

  // 2. String conversion and trimming
  const stringValue = String(rawValue).trim();
  if (stringValue === '') {
    errors.push(EMPTY_VALUE_CONFIG.MESSAGES.EMPTY_AFTER_TRIMMING(fieldName));
    return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
  }

  // 3. Special empty value handling
  if (SPECIAL_EMPTY_VALUES.includes(stringValue.toLowerCase())) {
    errors.push(EMPTY_VALUE_CONFIG.MESSAGES.SPECIAL_VALUE(fieldName, stringValue));
    return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
  }

  // 4. Field-specific processing logic
  // ... processing steps ...

  // 5. Return result with logging
  return { value: processedValue, errors, warnings, info };
};
```

### Cross-Field Logic Pattern
```typescript
case 'processMaterialCategory':
  // Check for cross-field logic: if category is empty but subtype has hyphenated value
  const subtypeValue = rowData['material detail'];  // Original field name
  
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

## Dictionary Mapping System

### Centralized Dictionary Structure
```typescript
export const MAPPING_DICTIONARY = {
  material_category: {
    'paper': 'Paper',
    'plastic': 'Plastic',
    'glass': 'Glass',
    'metal': 'Metal',
    // ... 20+ mappings
  },
  material_subtype: {
    'pe-ld': 'PE-LD',
    'hdpe': 'PE-HD',
    'pp': 'PP',
    // ... 30+ chemical mappings
  },
  // ... 20+ field dictionaries
};
```

### Specialized Mappers
```typescript
// countryMapper.ts
export const COUNTRY_MAPPINGS = {
  'germany': 'DE',
  'deu': 'DE',
  'de': 'DE',
  'made in germany': 'DE',
  // ... 50+ country mappings
};

// chemicalMapper.ts
export const CHEMICAL_MAPPINGS = {
  'pe-ld': 'PE-LD',
  'ldpe': 'PE-LD',
  'low density polyethylene': 'PE-LD',
  // ... 30+ chemical mappings
};

// materialMapper.ts
export const MATERIAL_MAPPINGS = {
  'paper': 'Paper',
  'cardboard': 'Paper',
  'glass': 'Glass',
  // ... 15+ material mappings
};
```

## Data Validation Patterns

### Empty Value Handling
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

### Numeric Value Processing
```typescript
// Percentage validation with range checking
if (parsedValue > 100) {
  errors.push(`${fieldName} value exceeds 100% (${parsedValue}), treated as empty`);
  return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
}

// Weight normalization (kg to g conversion)
if (lower.includes('kg')) {
  const kgValue = parseFloat(lower.replace('kg', '').trim());
  if (!isNaN(kgValue)) {
    const grams = Math.round(kgValue * 1000);
    info.push(`${fieldName} converted from kg to g: ${kgValue}kg -> ${grams}g`);
    return { value: grams.toString(), errors, warnings, info };
  }
}

// Complex text validation for weight fields
const cleanWeightPattern = /^\s*\d+(?:\.\d+)?\s*(?:g|gram|grams|kg|kilogram|kilograms)?\s*$/i;
const hasAdditionalText = !cleanWeightPattern.test(stringValue);

if (hasAdditionalText) {
  errors.push(`${fieldName} contains complex text beyond weight value: '${stringValue}' - should contain only weight and unit`);
  return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
}
```

## Spell Checking Integration

### Nspell Dictionary Loading
```typescript
import nspell from 'nspell';
import dictionary from 'dictionary-en-us';

const spell = nspell(dictionary);

// Spell checking with Levenshtein distance
const suggestions = spell.suggest(cleanedValue);
const bestSuggestion = suggestions.find(suggestion => 
  fastLevenshtein.get(cleanedValue, suggestion) <= 3
);
```

### PascalCase Detection and Conversion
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

## Error Handling Patterns

### Logging Categories
```typescript
interface ProcessResult {
  value: string;
  errors: string[];    // Critical issues that prevent processing
  warnings: string[];  // Non-critical issues that should be noted
  info: string[];      // Informational messages about transformations
}
```

### Conditional Logging
```typescript
// Only log when there's an actual change
if (stringValue !== processedValue) {
  info.push(`${fieldName} processed: '${stringValue}' -> '${processedValue}'`);
}

// Only log transformations, not "kept as-is" messages
if (originalValue !== finalValue) {
  info.push(`${fieldName} transformed: '${originalValue}' -> '${finalValue}'`);
}
```

## Performance Optimization

### Parallel Processing
```typescript
// Process all rows in parallel
const processedData = await Promise.all(data.map(async (row, rowIndex) => {
  // Process each row
}));
```

### Dictionary Caching
```typescript
// Load dictionaries once and reuse
const spell = nspell(dictionary);
const mappings = MAPPING_DICTIONARY[fieldName];
```

### Regex Optimization
```typescript
// Pre-compile regex patterns
const LEGACY_CODE_PATTERN = /[^a-zA-Z0-9-]/g;
const PASCAL_CASE_PATTERN = /^[A-Z][a-z]*[A-Z]/;
```

## Integration Points

### Common Library Integration
```typescript
import { GLOBAL_ENV, sequelize, defineUpload, downloadFileFromS3 } from '@common-library';
```

### S3 File Operations
```typescript
// Download file from S3
const tempFilePath = await downloadFileFromS3(documentKey);

// Clean up temp file
if (tempFilePath) {
  deleteTempFile(tempFilePath);
}
```

### Database Operations
```typescript
// Ensure DB connection before processing
await sequelize.authenticate();

// Update processing status using helper function
import { updateUploadStatus, markUploadAsFailed } from 'helpers';

// Update to COMPLETED after email is sent
await updateUploadStatus({
  documentKey,
  userID,
  status: 'COMPLETED',
  postgresModel: updatePostgresDBStatus
});

// Mark as FAILED on error
await markUploadAsFailed(documentKey, userID, updatePostgresDBStatus, 'processing error');
```

### Processing Status Management (2025-01-XX)

#### Status Update Helper
**Location**: `lambdas/process-data/src/helpers/updateUploadStatus.ts`

**Functions**:
- `updateUploadStatus(params)`: Updates status in both PostgreSQL and MongoDB
- `markUploadAsFailed(...)`: Convenience wrapper for FAILED status

**Status Flow**:
1. Lambda starts → MongoDB: `'PROCESSING'`
2. Email sent → Both: `'COMPLETED'`
3. Error occurs → Both: `'FAILED'`

**Implementation Pattern**:
```typescript
// Initial storage
const uploadData = {
  userID,
  documentKey,
  processingStatus: 'PROCESSING' as const, // Set initially
  // ... other fields
};

// After email sent
await updateUploadStatus({
  documentKey,
  userID,
  status: 'COMPLETED',
  postgresModel: updatePostgresDBStatus
});

// On error
catch (error) {
  await markUploadAsFailed(documentKey, userID, updatePostgresDBStatus, 'error reason');
}
```

## Testing Patterns

### Processor Testing
```typescript
// Test individual processor functions
const result = processMaterialCategory('Paper-Rigid', 'Material Category');
expect(result.value).toBe('Paper');
expect(result.info).toContain('extracted from Material Subtype');
```

### Cross-Field Logic Testing
```typescript
// Test cross-field extraction
const rowData = { 'material detail': 'Glass-Flexible' };
const result = processMaterialCategory('-', 'Material Category', rowData);
expect(result.value).toBe('Glass');
```

### Error Handling Testing
```typescript
// Test error conditions
const result = processMaterialCategory('', 'Material Category');
expect(result.errors).toContain('Material Category is empty, defaulting to -> \'-\'');
```
