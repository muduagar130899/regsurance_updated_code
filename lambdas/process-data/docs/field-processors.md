# Field Processors

## Overview
This document provides comprehensive documentation for all 34 field processors in the data-cleaner lambda.

## Processor Categories

### Text-Based Processors (10)

#### 1. processSKUCode
**Purpose**: Product SKU processing and validation
**Input**: Raw SKU value
**Output**: Standardized SKU format
**Logic**:
- Trim whitespace
- Convert to uppercase
- Validate format
- Handle special characters

#### 2. processProductName
**Purpose**: Product name cleaning and formatting
**Input**: Raw product name
**Output**: Cleaned product name
**Logic**:
- Trim whitespace
- Capitalize words
- Remove extra spaces
- Handle special characters

#### 3. processPackagingAssemblyId
**Purpose**: Assembly ID processing
**Input**: Raw assembly ID
**Output**: Standardized assembly ID
**Logic**:
- Trim whitespace
- Validate format
- Handle missing values
- Standardize format

#### 4. processComponentName
**Purpose**: Component name with spell checking
**Input**: Raw component name
**Output**: Corrected component name
**Logic**:
- Trim whitespace
- Spell checking
- Capitalize words
- Handle variations

#### 5. processComponentCount
**Purpose**: Component count with spell checking
**Input**: Raw component count
**Output**: Numeric component count
**Logic**:
- Extract numbers
- Handle text variations
- Validate range
- Default to 1 if invalid

#### 6. processMaterialCategory
**Purpose**: Material category with cross-field logic
**Input**: Raw material category
**Output**: Standardized material category
**Logic**:
- Cross-field logic for empty categories
- Extract from material subtype
- Dictionary mapping
- Capitalize format

#### 7. processMaterialSubtype
**Purpose**: Material subtype with spell checking
**Input**: Raw material subtype
**Output**: Corrected material subtype
**Logic**:
- Spell checking
- Dictionary mapping
- Handle hyphenated values
- Standardize format

#### 8. processLegacyCode
**Purpose**: Legacy reference code standardization
**Input**: Raw legacy code
**Output**: Standardized legacy code
**Logic**:
- Trim whitespace
- Validate format
- Handle missing values
- Standardize format

#### 9. processDataReviewer
**Purpose**: Data reviewer name formatting
**Input**: Raw reviewer name
**Output**: Formatted reviewer name
**Logic**:
- Trim whitespace
- Capitalize words
- Handle missing values
- Standardize format

#### 10. processNotes
**Purpose**: Notes field processing
**Input**: Raw notes
**Output**: Cleaned notes
**Logic**:
- Trim whitespace
- Handle line breaks
- Remove extra spaces
- Preserve formatting

### Numeric Processors (7)

#### 11. processComponentWeight
**Purpose**: Weight normalization (kg to g)
**Input**: Raw weight value
**Output**: Weight in grams
**Logic**:
- Extract numeric value
- Convert units (kg to g)
- Handle complex text (treat as error)
- Validate range

#### 12. processWeightUnit
**Purpose**: Weight unit standardization
**Input**: Raw weight unit
**Output**: Standardized unit
**Logic**:
- Dictionary mapping
- Handle variations
- Standardize format
- Default to 'g'

#### 13. processPCRContentPct
**Purpose**: Post-consumer recycled content percentage
**Input**: Raw percentage value
**Output**: Numeric percentage
**Logic**:
- Extract numeric value
- Validate range (0-100)
- Handle percentage symbols
- Default to 0 if invalid

#### 14. processSVHCConcentration
**Purpose**: SVHC concentration percentage
**Input**: Raw concentration value
**Output**: Numeric concentration
**Logic**:
- Extract numeric value
- Validate range (0-100)
- Handle percentage symbols
- Default to 0 if invalid

#### 15. processCompositeMaterial1Pct
**Purpose**: Composite material 1 percentage
**Input**: Raw percentage value
**Output**: Numeric percentage
**Logic**:
- Extract numeric value
- Validate range (0-100)
- Handle percentage symbols
- Default to 0 if invalid

#### 16. processCompositeMaterial2Pct
**Purpose**: Composite material 2 percentage
**Input**: Raw percentage value
**Output**: Numeric percentage
**Logic**:
- Extract numeric value
- Validate range (0-100)
- Handle percentage symbols
- Default to 0 if invalid

#### 17. processCompositeMaterial3Pct
**Purpose**: Composite material 3 percentage
**Input**: Raw percentage value
**Output**: Numeric percentage
**Logic**:
- Extract numeric value
- Validate range (0-100)
- Handle percentage symbols
- Default to 0 if invalid

### Categorical Processors (18)

#### 18. processPackagingLevel
**Purpose**: Packaging level mapping
**Input**: Raw packaging level
**Output**: Standardized packaging level
**Logic**:
- Dictionary mapping
- Handle variations
- Standardize format
- Default to 'Unknown'

#### 19. processFlexiblePlastic
**Purpose**: Flexible plastic (Yes/No)
**Input**: Raw flexible plastic value
**Output**: Boolean value
**Logic**:
- Yes/No mapping
- Handle variations
- Boolean conversion
- Default to 'No'

#### 20. processComponentColour
**Purpose**: Component color with PascalCase handling
**Input**: Raw color value
**Output**: Standardized color
**Logic**:
- PascalCase conversion
- Dictionary mapping
- Handle variations
- Standardize format

#### 21. processRecycledContentCert
**Purpose**: Recycled content certification
**Input**: Raw certification value
**Output**: Standardized certification
**Logic**:
- Yes/No mapping
- Handle variations
- Standardize format
- Default to 'No'

#### 22. processContactWithDG
**Purpose**: Contact with dangerous goods
**Input**: Raw contact value
**Output**: Boolean value
**Logic**:
- Yes/No mapping
- Handle variations
- Boolean conversion
- Default to 'No'

#### 23. processPackagingFormat
**Purpose**: Packaging format mapping
**Input**: Raw packaging format
**Output**: Standardized format
**Logic**:
- Dictionary mapping
- Handle variations
- Standardize format
- Default to 'Unknown'

#### 24. processSVHCPresence
**Purpose**: SVHC presence (Yes/No)
**Input**: Raw SVHC presence value
**Output**: Boolean value
**Logic**:
- Yes/No mapping
- Handle variations
- Boolean conversion
- Default to 'No'

#### 25. processRecyclabilityGrade
**Purpose**: Recyclability performance grade
**Input**: Raw recyclability grade
**Output**: Standardized grade
**Logic**:
- Grade mapping
- Handle variations
- Standardize format
- Default to 'Unknown'

#### 26. processReusablePackaging
**Purpose**: Reusable packaging (Yes/No)
**Input**: Raw reusable value
**Output**: Boolean value
**Logic**:
- Yes/No mapping
- Handle variations
- Boolean conversion
- Default to 'No'

#### 27. processFoodContactSafe
**Purpose**: Food contact safety
**Input**: Raw food contact value
**Output**: Boolean value
**Logic**:
- Yes/No mapping
- Handle variations
- Boolean conversion
- Default to 'No'

#### 28. processCosmeticsContactSafe
**Purpose**: Cosmetics contact safety
**Input**: Raw cosmetics contact value
**Output**: Boolean value
**Logic**:
- Yes/No mapping
- Handle variations
- Boolean conversion
- Default to 'No'

#### 29. processPFASConcern
**Purpose**: PFAS concern (Yes/No/Unknown)
**Input**: Raw PFAS concern value
**Output**: Standardized concern level
**Logic**:
- Yes/No/Unknown mapping
- Handle variations
- Standardize format
- Default to 'Unknown'

#### 30. processMaterialCountryOfOrigin
**Purpose**: Country of origin mapping
**Input**: Raw country value
**Output**: ISO country code
**Logic**:
- Country mapping
- ISO code conversion
- Handle variations
- Default to 'Unknown'

#### 31. processUNCertified
**Purpose**: UN certification (Yes/No)
**Input**: Raw UN certification value
**Output**: Boolean value
**Logic**:
- Yes/No mapping
- Handle variations
- Boolean conversion
- Default to 'No'

#### 32. processCompositeMaterial1
**Purpose**: Composite material 1 name
**Input**: Raw material name
**Output**: Standardized material name
**Logic**:
- Dictionary mapping
- Handle variations
- Standardize format
- Default to 'Unknown'

#### 33. processCompositeMaterial2
**Purpose**: Composite material 2 name
**Input**: Raw material name
**Output**: Standardized material name
**Logic**:
- Dictionary mapping
- Handle variations
- Standardize format
- Default to 'Unknown'

#### 34. processCompositeMaterial3
**Purpose**: Composite material 3 name
**Input**: Raw material name
**Output**: Standardized material name
**Logic**:
- Dictionary mapping
- Handle variations
- Standardize format
- Default to 'Unknown'

#### 35. processDataFlag
**Purpose**: Data flag processing
**Input**: Raw data flag
**Output**: Standardized flag
**Logic**:
- Flag mapping
- Handle variations
- Standardize format
- Default to 'Unknown'

## Processor Implementation

### Base Processor Structure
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

  // Check for empty values
  if (isEmptyValue(rawValue)) {
    result.errors.push(`${displayName} is empty, defaulting to -> '-'`);
    return result;
  }

  // Processing logic here
  const processedValue = processValue(rawValue);
  result.value = processedValue;

  return result;
};
```

### Empty Value Handling
```typescript
const isEmptyValue = (value: any): boolean => {
  return value === undefined || 
         value === null || 
         value === '' || 
         value === '-' ||
         SPECIAL_EMPTY_VALUES.includes(String(value).toLowerCase());
};
```

### Special Value Handling
```typescript
const SPECIAL_EMPTY_VALUES = [
  'n/a', 'na', 'null', 'undefined', 'empty', 
  'none', 'not applicable', 'not available'
];
```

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
  'pa': 'PA',
  'pc': 'PC',
  'pmma': 'PMMA',
  'ptfe': 'PTFE',
  'pu': 'PU',
  'eva': 'EVA',
  'tpu': 'TPU',
  'tpe': 'TPE',
  'tpr': 'TPR',
  'tpo': 'TPO',
  'tps': 'TPS',
  'tpu': 'TPU',
  'tpe': 'TPE',
  'tpr': 'TPR',
  'tpo': 'TPO',
  'tps': 'TPS'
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
  'wood': 'Wood',
  'fabric': 'Fabric',
  'leather': 'Leather',
  'rubber': 'Rubber',
  'ceramic': 'Ceramic',
  'stone': 'Stone',
  'bamboo': 'Bamboo',
  'cork': 'Cork'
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
  'spain': 'ES',
  'spanish': 'ES',
  'netherlands': 'NL',
  'dutch': 'NL',
  'belgium': 'BE',
  'belgian': 'BE',
  'austria': 'AT',
  'austrian': 'AT',
  'switzerland': 'CH',
  'swiss': 'CH',
  'united kingdom': 'GB',
  'uk': 'GB',
  'britain': 'GB',
  'british': 'GB',
  'usa': 'US',
  'united states': 'US',
  'america': 'US',
  'american': 'US',
  'canada': 'CA',
  'canadian': 'CA',
  'australia': 'AU',
  'australian': 'AU',
  'japan': 'JP',
  'japanese': 'JP',
  'china': 'CN',
  'chinese': 'CN',
  'india': 'IN',
  'indian': 'IN',
  'brazil': 'BR',
  'brazilian': 'BR',
  'mexico': 'MX',
  'mexican': 'MX',
  'russia': 'RU',
  'russian': 'RU',
  'south korea': 'KR',
  'korean': 'KR',
  'thailand': 'TH',
  'thai': 'TH',
  'vietnam': 'VN',
  'vietnamese': 'VN',
  'indonesia': 'ID',
  'indonesian': 'ID',
  'malaysia': 'MY',
  'malaysian': 'MY',
  'singapore': 'SG',
  'singaporean': 'SG',
  'philippines': 'PH',
  'filipino': 'PH',
  'taiwan': 'TW',
  'taiwanese': 'TW',
  'hong kong': 'HK',
  'hong kongese': 'HK',
  'macau': 'MO',
  'macanese': 'MO'
};
```

## Error Handling

### Error Types
- **Empty Fields**: Fields with missing values
- **Invalid Values**: Values that don't match expected format
- **Complex Text**: Text with additional information beyond expected format
- **Special Values**: Values treated as empty due to special characters

### Error Messages
```typescript
const EMPTY_VALUE_CONFIG = {
  DEFAULT_VALUE: '-',
  MESSAGES: {
    EMPTY: (fieldName: string) => `${fieldName} is empty, defaulting to -> '-'`,
    EMPTY_AFTER_TRIMMING: (fieldName: string) => `${fieldName} is empty after trimming, defaulting to -> '-'`,
    SPECIAL_VALUE: (fieldName: string, value: string) => `${fieldName} treated as empty for special value: '${value}'`
  }
};
```

## Testing

### Unit Tests
- Test each processor with various input values
- Test error handling and edge cases
- Test dictionary mappings
- Test cross-field logic

### Integration Tests
- Test with real Excel files
- Test data processing pipeline
- Test database operations
- Test email notifications

### Performance Tests
- Test with large datasets
- Test memory usage
- Test processing speed
- Test database performance

## Best Practices

### Processor Design
- Use consistent error handling
- Implement comprehensive logging
- Handle edge cases gracefully
- Provide meaningful error messages

### Performance
- Use efficient algorithms
- Minimize database calls
- Cache frequently used data
- Optimize memory usage

### Maintenance
- Keep processors up to date
- Document changes
- Test thoroughly
- Monitor performance
