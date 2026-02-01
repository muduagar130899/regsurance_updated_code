# Examples

## Overview
This document provides real-world examples of data processing in the data-cleaner lambda.

## Basic Usage

### Simple Data Processing
```bash
curl -X POST http://localhost:5000/api/v1/cleanup-data \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer your-token-here" \
  -d '{"documentKey": "926286211000.xlsx"}'
```

**Response**:
```json
{
  "status": "COMPLETED",
  "message": "Data cleaning completed successfully"
}
```

## Data Processing Examples

### Excel File Structure
```json
{
  "headers": [
    "sku code",
    "product name",
    "packaging component",
    "material general",
    "material detail",
    "packaging component weight (single unit) in grams",
    "packaging level",
    "component colour"
  ],
  "data": [
    {
      "sku code": "SKU0001",
      "product name": "Product A",
      "packaging component": "Tray",
      "material general": "",
      "material detail": "Paper-Rigid",
      "packaging component weight (single unit) in grams": "153.92 g total for 2 wrappers",
      "packaging level": "Primary",
      "component colour": "Red"
    }
  ]
}
```

### Processed Data Structure
```json
{
  "processedData": {
    "recordsProcessed": 1,
    "original": [
      {
        "sku code": "SKU0001",
        "product name": "Product A",
        "packaging component": "Tray",
        "material general": "",
        "material detail": "Paper-Rigid",
        "packaging component weight (single unit) in grams": "153.92 g total for 2 wrappers",
        "packaging level": "Primary",
        "component colour": "Red"
      }
    ],
    "processed": {
      "processed": true,
      "data": [
        {
          "rowIndex": 0,
          "data": {
            "product_sku": "SKU0001",
            "product_name": "Product A",
            "component_name": "Tray",
            "material_category": "Paper",
            "material_subtype": "Paper-Rigid",
            "component_weight_g": "-",
            "packaging_level": "Primary",
            "component_colour": "Red"
          },
          "errors": [
            "Component Weight (g) contains complex text beyond weight value: '153.92 g total for 2 wrappers' - should contain only weight and unit"
          ],
          "warnings": [],
          "info": [
            "Material Category extracted from Material Subtype: 'Paper-Rigid' -> 'Paper'"
          ]
        }
      ]
    }
  }
}
```

## Field Processing Examples

### Text Processing
```json
{
  "input": "  product name  ",
  "output": "Product Name",
  "processor": "processProductName"
}
```

### Numeric Processing
```json
{
  "input": "1.5 kg",
  "output": 1500,
  "processor": "processComponentWeight",
  "unit_conversion": "kg to g"
}
```

### Categorical Processing
```json
{
  "input": "primary",
  "output": "Primary",
  "processor": "processPackagingLevel",
  "mapping": "lowercase to capitalized"
}
```

### Cross-Field Logic
```json
{
  "material_category": "",
  "material_subtype": "Paper-Rigid",
  "result": {
    "material_category": "Paper",
    "info": ["Material Category extracted from Material Subtype: 'Paper-Rigid' -> 'Paper'"]
  }
}
```

## Error Handling Examples

### Empty Field Errors
```json
{
  "field": "material general",
  "value": "",
  "error": "Material Category is empty, defaulting to -> '-'",
  "result": "-"
}
```

### Complex Text Errors
```json
{
  "field": "packaging component weight (single unit) in grams",
  "value": "153.92 g total for 2 wrappers",
  "error": "Component Weight (g) contains complex text beyond weight value: '153.92 g total for 2 wrappers' - should contain only weight and unit",
  "result": "-"
}
```

### Invalid Value Errors
```json
{
  "field": "packaging component",
  "value": "Carton",
  "error": "Invalid packaging component",
  "result": "Carton"
}
```

### Special Value Errors
```json
{
  "field": "reusable?",
  "value": "0",
  "error": "Reusable Packaging? treated as empty for special value: '0'",
  "result": "-"
}
```

## Dictionary Mapping Examples

### Chemical Materials
```json
{
  "input": "pe-ld",
  "output": "PE-LD",
  "mapping": "CHEMICAL_MAPPINGS"
}
```

### Non-Chemical Materials
```json
{
  "input": "cardboard",
  "output": "Paper",
  "mapping": "MATERIAL_MAPPINGS"
}
```

### Countries
```json
{
  "input": "germany",
  "output": "DE",
  "mapping": "COUNTRY_MAPPINGS"
}
```

### Packaging Levels
```json
{
  "input": "primary",
  "output": "Primary",
  "mapping": "PACKAGING_LEVEL_MAPPINGS"
}
```

## Complete Processing Example

### Input Excel Data
```json
[
  {
    "sku code": "SKU0001",
    "product name": "Product A",
    "packaging component": "Tray",
    "material general": "",
    "material detail": "Paper-Rigid",
    "packaging component weight (single unit) in grams": "153.92 g total for 2 wrappers",
    "packaging level": "primary",
    "component colour": "red"
  },
  {
    "sku code": "SKU0002",
    "product name": "Product B",
    "packaging component": "Carton",
    "material general": "Metal",
    "material detail": "Steel-Coated",
    "packaging component weight (single unit) in grams": "250.5",
    "packaging level": "secondary",
    "component colour": "blue"
  }
]
```

### Processed Output
```json
{
  "processedData": {
    "recordsProcessed": 2,
    "original": [
      {
        "sku code": "SKU0001",
        "product name": "Product A",
        "packaging component": "Tray",
        "material general": "",
        "material detail": "Paper-Rigid",
        "packaging component weight (single unit) in grams": "153.92 g total for 2 wrappers",
        "packaging level": "primary",
        "component colour": "red"
      },
      {
        "sku code": "SKU0002",
        "product name": "Product B",
        "packaging component": "Carton",
        "material general": "Metal",
        "material detail": "Steel-Coated",
        "packaging component weight (single unit) in grams": "250.5",
        "packaging level": "secondary",
        "component colour": "blue"
      }
    ],
    "processed": {
      "processed": true,
      "data": [
        {
          "rowIndex": 0,
          "data": {
            "product_sku": "SKU0001",
            "product_name": "Product A",
            "component_name": "Tray",
            "material_category": "Paper",
            "material_subtype": "Paper-Rigid",
            "component_weight_g": "-",
            "packaging_level": "Primary",
            "component_colour": "Red"
          },
          "errors": [
            "Component Weight (g) contains complex text beyond weight value: '153.92 g total for 2 wrappers' - should contain only weight and unit"
          ],
          "warnings": [],
          "info": [
            "Material Category extracted from Material Subtype: 'Paper-Rigid' -> 'Paper'"
          ]
        },
        {
          "rowIndex": 1,
          "data": {
            "product_sku": "SKU0002",
            "product_name": "Product B",
            "component_name": "Carton",
            "material_category": "Metal",
            "material_subtype": "Steel-Coated",
            "component_weight_g": 250.5,
            "packaging_level": "Secondary",
            "component_colour": "Blue"
          },
          "errors": [],
          "warnings": [],
          "info": []
        }
      ]
    }
  }
}
```

## Error Processing Examples

### Multiple Errors per Row
```json
{
  "rowIndex": 0,
  "errors": [
    "Material Category is empty, defaulting to -> '-'",
    "Component Weight (g) contains complex text beyond weight value: '153.92 g total for 2 wrappers' - should contain only weight and unit",
    "Packaging Level is empty, defaulting to -> '-'"
  ],
  "warnings": [],
  "info": []
}
```

### Warnings and Info
```json
{
  "rowIndex": 1,
  "errors": [],
  "warnings": [
    "Component Colour spelling is correct: 'Red'"
  ],
  "info": [
    "Material Category extracted from Material Subtype: 'Paper-Rigid' -> 'Paper'",
    "Packaging Level standardized: 'primary' -> 'Primary'"
  ]
}
```

## Database Storage Examples

### MongoDB Document
```json
{
  "userID": 30,
  "documentKey": "926286211000.xlsx",
  "processingStatus": "COMPLETED",
  "headers": {
    "headersMapped": 8,
    "original": [
      "sku code",
      "product name",
      "packaging component",
      "material general",
      "material detail",
      "packaging component weight (single unit) in grams",
      "packaging level",
      "component colour"
    ],
    "standardizedHeaders": [
      "Product SKU",
      "Product Name",
      "Component Name",
      "Material Category",
      "Material Subtype",
      "Component Weight (g)",
      "Packaging Level",
      "Component Colour"
    ],
    "structuredMapping": {
      "product_sku": {
        "original": "sku code",
        "refined": "Product SKU"
      },
      "product_name": {
        "original": "product name",
        "refined": "Product Name"
      }
    }
  },
  "processedData": {
    "recordsProcessed": 2,
    "original": [...],
    "processed": {...}
  },
  "createdAt": "2025-01-23T10:30:00.000Z",
  "updatedAt": "2025-01-23T10:30:00.000Z"
}
```

### PostgreSQL Update
```sql
UPDATE uploads 
SET processing_status = 'COMPLETED', 
    updated_at = NOW() 
WHERE key_name = '926286211000.xlsx';
```

## Email Notification Examples

### Email Template
```html
<!DOCTYPE html>
<html>
<head>
  <title>Data Cleanup Completed</title>
</head>
<body>
  <h2>Data Cleanup Completed</h2>
  <p>Document: 926286211000.xlsx</p>
  <p>Records Processed: 2</p>
  <p>Processing Time: 1.5 seconds</p>
  <p>Completed on: 2025-01-23T10:30:00.000Z</p>
</body>
</html>
```

## Performance Examples

### Small File (100 rows)
- **Processing Time**: 0.8 seconds
- **Memory Usage**: 50MB
- **Database Operations**: 2 (MongoDB insert, PostgreSQL update)

### Medium File (1000 rows)
- **Processing Time**: 3.2 seconds
- **Memory Usage**: 150MB
- **Database Operations**: 2 (MongoDB insert, PostgreSQL update)

### Large File (10000 rows)
- **Processing Time**: 15.7 seconds
- **Memory Usage**: 500MB
- **Database Operations**: 2 (MongoDB insert, PostgreSQL update)

## Troubleshooting Examples

### File Download Issues
```json
{
  "error": "S3 download failed",
  "details": "Access denied for bucket: your-bucket-name",
  "suggestion": "Check S3 credentials and permissions"
}
```

### Excel Parsing Issues
```json
{
  "error": "Excel parsing failed",
  "details": "Invalid file format",
  "suggestion": "Ensure file is a valid Excel format (.xlsx)"
}
```

### Database Connection Issues
```json
{
  "error": "MongoDB connection failed",
  "details": "Connection timeout",
  "suggestion": "Check MongoDB server status and network connectivity"
}
```

### Processing Failures
```json
{
  "error": "Data processing failed",
  "details": "Memory limit exceeded",
  "suggestion": "Process file in smaller batches or increase memory limit"
}
```
