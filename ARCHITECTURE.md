# Regsurance Architecture

## Overview

The Regsurance application has been restructured to use a microservices architecture with serverless lambda functions for processing heavy operations.

## Architecture Components

### 1. Main Backend (`backend/`)
- **Purpose**: Handles authentication, file uploads, and basic database operations
- **Responsibilities**:
  - User authentication and session management
  - File upload to S3
  - Basic database operations
  - API endpoints for frontend

### 2. Lambda Functions (`lambdas/`)

#### Error Generator Lambda (`lambdas/error-generator/`)
- **Purpose**: Validates uploaded data and sends error notifications
- **Input**: Raw data from Excel files
- **Output**: Error reports and email notifications
- **Dependencies**: 
  - `generateErrorReport` helper
  - `convertAndSend` email service

#### Data Cleaner Lambda (`lambdas/data-cleaner/`)
- **Purpose**: Cleans and processes data, handles file merging
- **Input**: Raw data, headers, user info, S3 upload result
- **Output**: Cleaned and merged data
- **Dependencies**:
  - `cleanJson` helper
  - `createSpellChecker` for data cleaning
  - Dictionary files for spell checking

### 3. Frontend (`frontend/`)
- **Purpose**: User interface and client-side logic
- **Technology**: React with TypeScript, Ant Design
- **Features**: File upload, data visualization, user management

## Data Flow

```
1. User uploads file via Frontend
2. Backend receives file and uploads to S3
3. Backend saves basic file info to database
4. Backend triggers Error Generator Lambda (async)
5. Error Generator validates data and sends emails if needed
6. Backend triggers Data Cleaner Lambda (async)
7. Data Cleaner processes and cleans data
8. Data Cleaner updates database with processed data
```

## File Structure

```
regsurance/
├── backend/                 # Main backend application
│   ├── routes/             # API routes
│   ├── models/             # Database models
│   ├── middleware/         # Authentication middleware
│   └── utils/              # Utility functions
├── lambdas/                # Serverless functions
│   ├── error-generator/    # Error validation and email
│   ├── data-cleaner/       # Data processing and cleaning
│   └── helpers/            # Shared helper functions
├── frontend/               # React frontend
└── docs/                   # Documentation
```

## Benefits of This Architecture

1. **Scalability**: Lambda functions auto-scale based on demand
2. **Cost Efficiency**: Pay only for actual processing time
3. **Separation of Concerns**: Each component has a specific responsibility
4. **Maintainability**: Easier to update and deploy individual components
5. **Performance**: Heavy processing doesn't block the main application

## Deployment

### Backend
- Deploy to your preferred hosting platform (AWS EC2, Heroku, etc.)
- Ensure MongoDB and S3 access

### Lambda Functions
- Use the provided `deploy.sh` script
- Configure IAM roles and permissions
- Set up environment variables

### Frontend
- Deploy to static hosting (AWS S3, Netlify, Vercel, etc.)
- Configure API endpoints

## Environment Variables

### Backend
- `MONGODB_URI`
- `AWS_ACCESS_KEY_ID`
- `AWS_SECRET_ACCESS_KEY`
- `AWS_S3_BUCKET`

### Lambda Functions
- `MONGODB_URI`
- `EMAIL_SERVICE_CONFIG`
- `AWS_S3_BUCKET`

## Next Steps

1. **Deploy Lambda Functions**: Use the deployment script
2. **Configure API Gateway**: Set up endpoints for lambda functions
3. **Update Backend**: Add lambda invocation logic
4. **Testing**: Test the complete flow
5. **Monitoring**: Set up CloudWatch for lambda monitoring
