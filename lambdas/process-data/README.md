# Data Cleaner Lambda

## Overview
The data-cleaner lambda processes Excel files uploaded to S3, cleans and validates data using 34 specialized processors, and stores the processed data in MongoDB while tracking status in PostgreSQL. This service handles complex data transformation, validation, and storage operations.

## Table of Contents
1. [Architecture](#architecture)
2. [Quick Start](#quick-start)
3. [Data Processing](#data-processing)
4. [API Reference](#api-reference)
5. [Documentation](#documentation)
6. [Development](#development)
7. [Troubleshooting](#troubleshooting)

## Architecture

### Database Integration
- **MongoDB**: Primary storage for processed data with full structure
- **PostgreSQL**: Status tracking and metadata management
- **S3**: File storage and retrieval
- **Hybrid Architecture**: Dual database setup for optimal performance

### Core Components
- **34 Field Processors**: Specialized data cleaning and validation
- **Cross-Field Logic**: Material category extraction from subtypes
- **Dictionary Mappings**: Centralized field and value mappings
- **Email Service**: Data cleanup completion notifications
- **Authorization Middleware**: Secure API endpoints

## Quick Start

### Prerequisites
- Node.js 18+
- MongoDB connection
- PostgreSQL connection
- AWS S3 access
- Email service configuration

### Installation
```bash
cd lambdas/data-cleaner
pnpm install
```

### Development
```bash
# Build the lambda
pnpm run build

# Run in development mode
pnpm run dev
```

### Environment Variables
```env
# Database connections
MONGODB_URI=mongodb://localhost:27017/regsurance
POSTGRES_URI=postgresql://user:password@localhost:5432/regsurance

# AWS S3 configuration
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
AWS_REGION=us-east-1
S3_BUCKET_NAME=your-bucket-name

# Email configuration
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password

# Server configuration
PORT=5000
```

## Data Processing

### Processing Flow
1. **File Download**: Download Excel file from S3
2. **Excel Parsing**: Parse Excel file into structured data
3. **Header Mapping**: Create standardized header mappings
4. **Row Processing**: Process each row with 34 specialized processors
5. **Cross-Field Logic**: Extract material categories from subtypes
6. **Data Storage**: Store processed data in MongoDB
7. **Status Update**: Update PostgreSQL status to COMPLETED
8. **Email Notification**: Send completion confirmation

### Field Processors (34 Total)

#### Text-Based Processors
1. **processSKUCode** - Product SKU processing
2. **processProductName** - Product name cleaning and formatting
3. **processPackagingAssemblyId** - Assembly ID processing
4. **processComponentName** - Component name with spell checking
5. **processComponentCount** - Component count with spell checking
6. **processMaterialCategory** - Material category with cross-field logic
7. **processMaterialSubtype** - Material subtype with spell checking
8. **processLegacyCode** - Legacy reference code standardization
9. **processDataReviewer** - Data reviewer name formatting
10. **processNotes** - Notes field processing

#### Numeric Processors
11. **processComponentWeight** - Weight normalization (kg to g)
12. **processWeightUnit** - Weight unit standardization
13. **processPCRContentPct** - Post-consumer recycled content percentage
14. **processSVHCConcentration** - SVHC concentration percentage
15. **processCompositeMaterial1Pct** - Composite material 1 percentage
16. **processCompositeMaterial2Pct** - Composite material 2 percentage
17. **processCompositeMaterial3Pct** - Composite material 3 percentage

#### Categorical Processors
18. **processPackagingLevel** - Packaging level mapping
19. **processFlexiblePlastic** - Flexible plastic (Yes/No)
20. **processComponentColour** - Component color with PascalCase handling
21. **processRecycledContentCert** - Recycled content certification
22. **processContactWithDG** - Contact with dangerous goods
23. **processPackagingFormat** - Packaging format mapping
24. **processSVHCPresence** - SVHC presence (Yes/No)
25. **processRecyclabilityGrade** - Recyclability performance grade
26. **processReusablePackaging** - Reusable packaging (Yes/No)
27. **processFoodContactSafe** - Food contact safety
28. **processCosmeticsContactSafe** - Cosmetics contact safety
29. **processPFASConcern** - PFAS concern (Yes/No/Unknown)
30. **processMaterialCountryOfOrigin** - Country of origin mapping
31. **processUNCertified** - UN certification (Yes/No)
32. **processCompositeMaterial1** - Composite material 1 name
33. **processCompositeMaterial2** - Composite material 2 name
34. **processCompositeMaterial3** - Composite material 3 name
35. **processDataFlag** - Data flag processing

## API Reference

### Endpoint
```
POST /api/v1/cleanup-data
```

### Request Body
```json
{
  "documentKey": "926286211000.xlsx"
}
```

### Response
```json
{
  "status": "COMPLETED",
  "message": "Data cleaning completed successfully"
}
```

### Headers
- **Authorization**: `Bearer <token>` (required)
- **X-ACCESS-LAYER**: `SUPER_USER` (bypass option)
- **X-TRIGGERED**: `EVENT_BRIDGE` (bypass option)

### Status Flow
1. **PROCESSING** → File uploaded to S3, Data cleaning in progress
2. **COMPLETED** → Data cleaning finished, stored in MongoDB
3. **FAILED** → If any step fails

## Documentation

### Core Documentation
- **[Data Processing Logic](./docs/data-processing.md)** - Detailed data processing implementation
- **[Field Processors](./docs/field-processors.md)** - Complete processor documentation
- **[Cross-Field Logic](./docs/cross-field-logic.md)** - Material category extraction
- **[Dictionary Mappings](./docs/dictionary-mappings.md)** - Field and value mappings
- **[API Documentation](./docs/api-reference.md)** - Complete API reference
- **[Examples](./docs/examples.md)** - Real-world usage examples
- **[Troubleshooting](./docs/troubleshooting.md)** - Common issues and solutions
- **[Error Processing](./docs/error-processing.md)** - Error detection, mapping, and reporting

### Architecture Documentation
- **[Database Integration](./docs/database-integration.md)** - MongoDB and PostgreSQL setup
- **[S3 Integration](./docs/s3-integration.md)** - File storage and retrieval
- **[Email Service](./docs/email-service.md)** - Email configuration and templates
- **[Authorization](./docs/authorization.md)** - Security and middleware setup

## Development

### Project Structure
```
lambdas/process-data/
├── src/
│   ├── routes/
│   │   └── cleanup-data.ts        # Main data processing and error reporting logic
│   ├── helpers/
│   │   ├── processors/            # 34 field processors
│   │   ├── dictionaryMapping/     # Dictionary mappings
│   │   └── dataMapping.ts         # Data mapping logic
│   ├── middlewares/
│   │   ├── validateAuthorization.ts
│   │   └── index.ts
│   └── index.ts                   # Express app setup
├── docs/
│   ├── data-processing.md         # Core data processing logic
│   ├── error-processing.md        # Error detection and reporting
│   ├── field-processors.md        # Processor documentation
│   ├── cross-field-logic.md       # Cross-field logic details
│   ├── dictionary-mappings.md    # Mapping documentation
│   ├── api-reference.md           # API documentation
│   ├── examples.md                # Usage examples
│   ├── troubleshooting.md        # Troubleshooting guide
│   ├── database-integration.md    # Database setup
│   ├── s3-integration.md          # S3 configuration
│   ├── email-service.md           # Email configuration
│   └── authorization.md           # Security setup
├── dist/                          # Built files
└── README.md                      # This file
```

### Key Features
- **34 Specialized Processors**: Comprehensive data cleaning and validation
- **Cross-Field Logic**: Intelligent material category extraction
- **Dictionary Mappings**: Centralized field and value mappings
- **MongoDB Storage**: Full processed data storage with structure
- **PostgreSQL Tracking**: Status and metadata management
- **S3 Integration**: File storage and retrieval
- **Email Notifications**: Data cleanup completion alerts
- **Authorization**: Secure API endpoints with token validation

### Dependencies
- **@common-library**: MongoDB/PostgreSQL models, email service, S3 utilities
- **helpers**: Excel parsing, data mapping, field processors
- **express**: Web framework
- **mongoose**: MongoDB ODM
- **sequelize**: PostgreSQL ORM
- **xlsx**: Excel file processing
- **nodemailer**: Email service

## Troubleshooting

### Common Issues

#### 1. File Download Failures
**Problem**: Cannot download file from S3.

**Solutions**:
- Check S3 credentials and permissions
- Verify file exists in S3 bucket
- Check network connectivity
- Validate S3 configuration

#### 2. Excel Parsing Errors
**Problem**: Cannot parse Excel file.

**Solutions**:
- Check file format and encoding
- Verify Excel file structure
- Test with sample files
- Check file permissions

#### 3. Database Connection Issues
**Problem**: MongoDB or PostgreSQL connection failures.

**Solutions**:
- Check connection strings
- Verify database server status
- Test network connectivity
- Validate authentication credentials

#### 4. Processing Failures
**Problem**: Data processing fails during execution.

**Solutions**:
- Check input data format
- Verify processor logic
- Test with sample data
- Review error logs

### Debug Logging
The system includes comprehensive debug logging:

```typescript
console.log('Received cleanup request:', req.body);
console.log('Downloading file from S3...');
console.log('Parsing Excel file...');
console.log('Processing data row by row...');
console.log('Data stored successfully in MongoDB');
```

### Status Tracking
Monitor the status flow:
1. **PROCESSING**: File uploaded to S3, Data cleaning in progress
2. **COMPLETED**: Data cleaning finished
3. **FAILED**: Error in processing

## Contributing

### Development Guidelines
1. Follow TypeScript best practices
2. Add comprehensive error handling
3. Include debug logging for troubleshooting
4. Update documentation for new features
5. Test with real data scenarios

### Code Style
- Use meaningful variable names
- Add JSDoc comments for functions
- Follow consistent error handling patterns
- Include comprehensive logging

## License
This project is part of the RegSurance platform.
