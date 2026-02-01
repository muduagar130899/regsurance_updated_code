# Cross-Field Logic

## Overview
This document explains the cross-field logic implementation in the data-cleaner lambda, specifically the material category extraction from material subtype fields.

## Cross-Field Logic Implementation

### Material Category Extraction
The system implements intelligent cross-field logic to extract material categories from material subtype fields when the material category field is empty.

#### Logic Flow
```typescript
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
```

## Examples

### Successful Extractions

#### Example 1: Paper Category
**Input Data**:
```json
{
  "material general": "-",
  "material detail": "Paper-Rigid"
}
```

**Processing**:
- `material_category` is empty (`"-"`)
- `material_subtype` has hyphenated value (`"Paper-Rigid"`)
- Extract first part: `"Paper"`
- Capitalize: `"Paper"`

**Result**:
```json
{
  "material_category": "Paper",
  "info": ["Material Category extracted from Material Subtype: 'Paper-Rigid' -> 'Paper'"]
}
```

#### Example 2: Glass Category
**Input Data**:
```json
{
  "material general": "",
  "material detail": "Glass-Flexible"
}
```

**Processing**:
- `material_category` is empty (`""`)
- `material_subtype` has hyphenated value (`"Glass-Flexible"`)
- Extract first part: `"Glass"`
- Capitalize: `"Glass"`

**Result**:
```json
{
  "material_category": "Glass",
  "info": ["Material Category extracted from Material Subtype: 'Glass-Flexible' -> 'Glass'"]
}
```

#### Example 3: Metal Category
**Input Data**:
```json
{
  "material general": null,
  "material detail": "Metal-Coated"
}
```

**Processing**:
- `material_category` is empty (`null`)
- `material_subtype` has hyphenated value (`"Metal-Coated"`)
- Extract first part: `"Metal"`
- Capitalize: `"Metal"`

**Result**:
```json
{
  "material_category": "Metal",
  "info": ["Material Category extracted from Material Subtype: 'Metal-Coated' -> 'Metal'"]
}
```

### No Extraction Cases

#### Example 1: Category Already Present
**Input Data**:
```json
{
  "material general": "Metal",
  "material detail": "Paper-Rigid"
}
```

**Processing**:
- `material_category` is not empty (`"Metal"`)
- No extraction needed

**Result**:
```json
{
  "material_category": "Metal",
  "info": []
}
```

#### Example 2: No Hyphenated Subtype
**Input Data**:
```json
{
  "material general": "",
  "material detail": "Rigid"
}
```

**Processing**:
- `material_category` is empty (`""`)
- `material_subtype` has no hyphen (`"Rigid"`)
- No extraction possible

**Result**:
```json
{
  "material_category": "-",
  "errors": ["Material Category is empty, defaulting to -> '-'"]
}
```

#### Example 3: Empty Subtype
**Input Data**:
```json
{
  "material general": "",
  "material detail": ""
}
```

**Processing**:
- `material_category` is empty (`""`)
- `material_subtype` is empty (`""`)
- No extraction possible

**Result**:
```json
{
  "material_category": "-",
  "errors": ["Material Category is empty, defaulting to -> '-'"]
}
```

## Implementation Details

### Empty Value Detection
```typescript
const isCategoryEmpty = 
  rawValue === undefined || 
  rawValue === null || 
  rawValue === '' || 
  rawValue === '-' ||
  SPECIAL_EMPTY_VALUES.includes(String(rawValue).toLowerCase());
```

### Hyphenated Value Detection
```typescript
const subtypeString = String(subtypeValue || '').trim();
const hasHyphenatedSubtype = subtypeString.includes('-') && subtypeString.length > 0;
```

### Category Extraction
```typescript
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

## Special Cases

### Multiple Hyphens
**Input**: `"Paper-Coated-Rigid"`
**Extraction**: `"Paper"` (first part only)
**Result**: `"Paper"`

### Single Hyphen
**Input**: `"Glass-Flexible"`
**Extraction**: `"Glass"`
**Result**: `"Glass"`

### No Hyphen
**Input**: `"Rigid"`
**Extraction**: None
**Result**: No extraction

### Empty Subtype
**Input**: `""`
**Extraction**: None
**Result**: No extraction

## Error Handling

### Invalid Subtype Format
```typescript
// Handle cases where subtype is not a string
const subtypeString = String(subtypeValue || '').trim();
```

### Empty Extraction
```typescript
// Ensure extracted category is not empty
if (firstPart.length > 0) {
  const capitalizedCategory = firstPart.charAt(0).toUpperCase() + firstPart.slice(1).toLowerCase();
  // ... processing
}
```

### Fallback Logic
```typescript
// If extraction fails, fall back to standard empty handling
if (!isCategoryEmpty || !hasHyphenatedSubtype || firstPart.length === 0) {
  // Standard empty value handling
  result.errors.push(`${displayName} is empty, defaulting to -> '-'`);
  result.value = EMPTY_VALUE_CONFIG.DEFAULT_VALUE;
}
```

## Logging

### Successful Extraction
```typescript
console.log(`Material Category extracted from Material Subtype: '${subtypeString}' -> '${capitalizedCategory}'`);
```

### No Extraction
```typescript
console.log(`No cross-field extraction: category=${rawValue}, subtype=${subtypeValue}`);
```

### Debug Information
```typescript
console.log(`Cross-field logic: isEmpty=${isCategoryEmpty}, hasHyphen=${hasHyphenatedSubtype}, firstPart='${firstPart}'`);
```

## Testing

### Unit Tests
```typescript
// Test successful extraction
test('should extract Paper from Paper-Rigid', () => {
  const result = processMaterialCategory('', { 'material detail': 'Paper-Rigid' });
  expect(result.value).toBe('Paper');
  expect(result.info).toContain('Material Category extracted from Material Subtype: \'Paper-Rigid\' -> \'Paper\'');
});

// Test no extraction when category exists
test('should not extract when category exists', () => {
  const result = processMaterialCategory('Metal', { 'material detail': 'Paper-Rigid' });
  expect(result.value).toBe('Metal');
  expect(result.info).toHaveLength(0);
});

// Test no extraction when no hyphen
test('should not extract when no hyphen', () => {
  const result = processMaterialCategory('', { 'material detail': 'Rigid' });
  expect(result.value).toBe('-');
  expect(result.errors).toContain('Material Category is empty, defaulting to -> \'-\'');
});
```

### Integration Tests
```typescript
// Test with real data
test('should process real Excel data with cross-field logic', async () => {
  const data = [
    { 'material general': '', 'material detail': 'Paper-Rigid' },
    { 'material general': 'Metal', 'material detail': 'Steel-Coated' },
    { 'material general': '', 'material detail': 'Glass-Flexible' }
  ];
  
  const processedData = await processData(data);
  
  expect(processedData[0].data.material_category).toBe('Paper');
  expect(processedData[1].data.material_category).toBe('Metal');
  expect(processedData[2].data.material_category).toBe('Glass');
});
```

## Performance Considerations

### Efficient Processing
- Check empty values first
- Use string methods efficiently
- Minimize string operations
- Cache results when possible

### Memory Usage
- Avoid unnecessary string creation
- Use efficient string methods
- Clean up temporary variables
- Monitor memory usage

## Future Enhancements

### Additional Cross-Field Logic
- Extract material type from weight units
- Extract packaging level from component names
- Extract country from material descriptions
- Extract certification from notes

### Advanced Extraction
- Use machine learning for extraction
- Implement fuzzy matching
- Add context-aware extraction
- Support multiple extraction patterns

### Configuration
- Make extraction rules configurable
- Support custom extraction patterns
- Add extraction validation
- Implement extraction metrics
