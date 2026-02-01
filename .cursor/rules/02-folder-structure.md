# RegSurance Project Folder Structure & Understanding

## Root Project Structure

```
regsurance/
├── .cursor/
│   └── rules/                    # Modular cursor context files
├── common-library/               # Shared utilities and services
├── backend/                      # Node.js/Express backend
├── frontend/                     # React/Vite frontend
├── lambdas/                      # AWS Lambda functions
│   ├── data-cleaner/            # Data processing lambda
│   └── error-generator/         # Error handling lambda
├── _docs/                       # Project documentation
├── _scripts/                    # Utility scripts
└── node_modules/                # Dependencies
```

## Common Library Structure

```
common-library/
├── config/                      # Configuration files
│   ├── database.ts             # Database connections
│   ├── env.ts                  # Environment variables
│   └── swagger.json            # API documentation
├── emailTemplates/             # Email template components
│   ├── dataCleanupConfirmation.ts
│   ├── errorReport.ts
│   └── otpVerification.ts
├── emailService/               # Email service layer
│   ├── transporter.ts          # Nodemailer configuration
│   ├── baseEmailService.ts     # Base email functionality
│   ├── otpService.ts           # OTP email service
│   ├── dataCleanupService.ts   # Data cleanup notifications
│   └── errorReportService.ts   # Error reporting service
├── helpers/                    # Utility functions
│   ├── s3Service.ts           # AWS S3 operations
│   └── excelParser.ts         # Excel file parsing
├── models/                     # Data models
│   ├── user.ts               # User model
│   ├── upload.ts             # Upload model
│   └── session.ts            # Session model
└── index.ts                   # Main exports
```

## Data Cleaner Lambda Structure

```
lambdas/data-cleaner/
├── src/
│   ├── helpers/
│   │   ├── processors/         # Individual field processors
│   │   │   ├── processSKUCode.ts
│   │   │   ├── processProductName.ts
│   │   │   ├── processMaterialCategory.ts
│   │   │   ├── processMaterialSubtype.ts
│   │   │   ├── processComponentWeight.ts
│   │   │   ├── processWeightUnit.ts
│   │   │   ├── processPackagingLevel.ts
│   │   │   ├── processFlexiblePlastic.ts
│   │   │   ├── processComponentColour.ts
│   │   │   ├── processPCRContentPct.ts
│   │   │   ├── processRecycledContentCert.ts
│   │   │   ├── processContactWithDG.ts
│   │   │   ├── processPackagingFormat.ts
│   │   │   ├── processSVHCPresence.ts
│   │   │   ├── processSVHCConcentration.ts
│   │   │   ├── processRecyclabilityGrade.ts
│   │   │   ├── processReusablePackaging.ts
│   │   │   ├── processFoodContactSafe.ts
│   │   │   ├── processCosmeticsContactSafe.ts
│   │   │   ├── processPFASConcern.ts
│   │   │   ├── processMaterialCountryOfOrigin.ts
│   │   │   ├── processUNCertified.ts
│   │   │   ├── processCompositeMaterial1.ts
│   │   │   ├── processCompositeMaterial2.ts
│   │   │   ├── processCompositeMaterial3.ts
│   │   │   ├── processCompositeMaterial1Pct.ts
│   │   │   ├── processCompositeMaterial2Pct.ts
│   │   │   ├── processCompositeMaterial3Pct.ts
│   │   │   ├── processLegacyCode.ts
│   │   │   ├── processDataReviewer.ts
│   │   │   ├── processDataFlag.ts
│   │   │   └── processNotes.ts
│   │   ├── dictionaryMapping/   # Mappings and dictionaries
│   │   │   ├── dictionaryMapping.ts
│   │   │   ├── countryMapper.ts
│   │   │   ├── chemicalMapper.ts
│   │   │   ├── materialMapper.ts
│   │   │   └── index.ts
│   │   ├── dataMapping.ts      # Core processing logic
│   │   ├── headerMapping.ts    # Header transformation
│   │   └── index.ts           # Helper exports
│   ├── routes/
│   │   └── cleanup-data.ts     # Main API endpoint
│   └── _scripts/
│       └── build.ts            # Build configuration
├── dist/                       # Compiled output
├── package.json               # Dependencies
├── tsconfig.json              # TypeScript config
└── README.md                  # Documentation
```

## Backend Structure

```
backend/
├── middleware/                 # Express middleware
│   ├── auth.js               # Authentication
│   ├── cors.js               # CORS handling
│   ├── errorHandler.js       # Error handling
│   ├── rateLimiter.js        # Rate limiting
│   └── validators.js         # Input validation
├── routes/                    # API routes
│   ├── auth.js               # Authentication routes
│   ├── user.js               # User management
│   ├── fileUpload.js         # File upload handling
│   └── regsuranceUsers.js    # User-specific routes
├── utils/                     # Utility functions
│   ├── emailService.js       # Email functionality
│   ├── s3Service.js          # S3 operations
│   └── timestampUtils.js     # Time utilities
├── migrations/                # Database migrations
├── dist/                      # Compiled output
└── package.json              # Dependencies
```

## Frontend Structure

```
frontend/
├── src/
│   ├── components/            # React components
│   │   ├── [32 files]         # Various UI components
│   ├── pages/                 # Page components
│   │   ├── [27 files]         # Application pages
│   ├── layouts/               # Layout components
│   │   ├── MainLayout/        # Main app layout
│   │   └── Guest/             # Guest layout
│   ├── context/               # React context
│   ├── redux/                 # State management
│   ├── constants/             # Application constants
│   ├── types/                 # TypeScript types
│   └── utils/                 # Utility functions
├── public/                    # Static assets
├── dist/                      # Build output
└── package.json              # Dependencies
```

## Key Integration Points

### Data Flow
1. **Frontend** → **Backend** → **Lambda** → **Database**
2. **S3** ↔ **Lambda** (file processing)
3. **Common Library** ↔ **All Services** (shared functionality)

### Shared Dependencies
- **common-library**: Used by backend, lambdas, and frontend
- **Database**: PostgreSQL for backend, MongoDB for common-library
- **AWS Services**: S3 for file storage, Lambda for processing

### Build Process
- **TypeScript**: All services use TypeScript
- **ESBuild**: Lambda functions use ESBuild for compilation
- **Vite**: Frontend uses Vite for development and building
- **Turbo**: Monorepo build orchestration

## File Naming Conventions

### Processors
- Pattern: `process[FieldName].ts`
- Example: `processMaterialCategory.ts`

### Mappers
- Pattern: `[type]Mapper.ts`
- Example: `countryMapper.ts`, `chemicalMapper.ts`

### Services
- Pattern: `[service]Service.ts`
- Example: `s3Service.ts`, `emailService.ts`

### Components
- Pattern: `[ComponentName].tsx`
- Example: `DataCleaner.tsx`, `UserDashboard.tsx`

## Import Patterns

### Common Library Imports
```typescript
import { GLOBAL_ENV, sequelize, defineUpload } from '@common-library';
```

### Relative Imports
```typescript
import { processMaterialCategory } from './processors/processMaterialCategory';
import { MAPPING_DICTIONARY } from './dictionaryMapping/dictionaryMapping';
```

### Absolute Imports
```typescript
import { getDisplayNameForField } from 'helpers';
```
