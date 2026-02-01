# API Reference

## Overview
Complete API reference for the Data Cleaner Lambda service.

## Base URL
```
http://localhost:5000/api/v1
```

## Authentication
All endpoints require authentication via Bearer token or bypass headers.

### Headers
- **Authorization**: `Bearer <token>` (required)
- **X-ACCESS-LAYER**: `SUPER_USER` (bypass option)
- **X-TRIGGERED**: `EVENT_BRIDGE` (bypass option)

## Endpoints

### Cleanup Data
Process Excel files and clean data using 34 specialized processors.

#### Request
```http
POST /api/v1/cleanup-data
Content-Type: application/json
Authorization: Bearer <token>

{
  "documentKey": "926286211000.xlsx"
}
```

#### Response
```json
{
  "status": "COMPLETED",
  "message": "Data cleaning completed successfully"
}
```

#### Parameters
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| documentKey | string | Yes | S3 object key for the uploaded file |

#### Response Fields
| Field | Type | Description |
|-------|------|-------------|
| status | string | Processing status (COMPLETED, FAILED) |
| message | string | Status message |

#### Status Codes
| Code | Description |
|------|-------------|
| 200 | Success - Data cleaning completed |
| 400 | Bad Request - Missing documentKey |
| 401 | Unauthorized - Invalid or missing token |
| 404 | Not Found - User or file not found |
| 500 | Internal Server Error |

#### Error Responses
```json
{
  "error": "Token not found",
  "message": "Authorization header is required"
}
```

```json
{
  "error": "User not found for triggered document key",
  "success": false
}
```

```json
{
  "error": "Internal server error",
  "details": "Error message here",
  "success": false
}
```

## Request Examples

### cURL
```bash
curl -X POST http://localhost:5000/api/v1/cleanup-data \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer your-token-here" \
  -d '{"documentKey": "926286211000.xlsx"}'
```

### JavaScript (Fetch)
```javascript
const response = await fetch('http://localhost:5000/api/v1/cleanup-data', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer your-token-here'
  },
  body: JSON.stringify({
    documentKey: '926286211000.xlsx'
  })
});

const data = await response.json();
console.log(data.status);
```

### Python (Requests)
```python
import requests

url = 'http://localhost:5000/api/v1/cleanup-data'
headers = {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer your-token-here'
}
data = {
    'documentKey': '926286211000.xlsx'
}

response = requests.post(url, headers=headers, json=data)
result = response.json()
print(result['status'])
```

## Bypass Authentication

### Super User Bypass
```http
POST /api/v1/cleanup-data
Content-Type: application/json
X-ACCESS-LAYER: SUPER_USER

{
  "documentKey": "926286211000.xlsx"
}
```

### Event Bridge Bypass
```http
POST /api/v1/cleanup-data
Content-Type: application/json
X-TRIGGERED: EVENT_BRIDGE

{
  "documentKey": "926286211000.xlsx"
}
```

## Response Examples

### Successful Response
```json
{
  "status": "COMPLETED",
  "message": "Data cleaning completed successfully"
}
```

### Error Response
```json
{
  "error": "Internal server error",
  "details": "MongoDB connection failed",
  "success": false
}
```

## Processing Flow

### Step 1: File Download
- Download Excel file from S3
- Validate file format
- Check file permissions

### Step 2: Excel Parsing
- Parse Excel file into structured data
- Extract headers and data rows
- Validate data format

### Step 3: Header Mapping
- Create structured header mapping
- Standardize header names
- Map original to refined field names

### Step 4: Row Processing
- Process each row with 34 specialized processors
- Apply cross-field logic
- Generate errors, warnings, and info messages

### Step 5: Data Storage
- Store processed data in MongoDB
- Update PostgreSQL status
- Send email notification

## Data Processing

### Field Processors (34 Total)
- **Text Processors**: SKU, Product Name, Component Name, etc.
- **Numeric Processors**: Weight, Percentages, Counts, etc.
- **Categorical Processors**: Packaging Level, Materials, Certifications, etc.

### Cross-Field Logic
- **Material Category Extraction**: Extract from material subtype when empty
- **Intelligent Mapping**: Use dictionary mappings for standardization
- **Error Handling**: Comprehensive error detection and reporting

### Dictionary Mappings
- **Chemical Materials**: PE-LD, HDPE, PP, PET, PVC, etc.
- **Non-Chemical Materials**: Paper, Glass, Metal, Plastic, etc.
- **Countries**: Germany (DE), France (FR), Italy (IT), etc.
- **Packaging Levels**: Primary, Secondary, Tertiary, etc.

## Status Tracking

### Status Flow
1. **PROCESSING** → Data cleaning in progress (MongoDB: set when lambda starts)
2. **COMPLETED** → Email sent (error report or confirmation) - final success state
3. **FAILED** → If any step fails during processing

### Database Updates
- **PostgreSQL**: Update processing_status to 'COMPLETED' (after email is sent)
- **MongoDB**: Store processed data with processingStatus 'PROCESSING' initially, then 'COMPLETED' or 'FAILED'
- **Email**: Send error report (if errors) or confirmation email (if no errors)

## Error Handling

### Common Errors
- **File Download Failures**: S3 access issues
- **Excel Parsing Errors**: Invalid file format
- **Database Connection Issues**: MongoDB/PostgreSQL failures
- **Processing Failures**: Data validation errors

### Error Recovery
- **Retry Logic**: Automatic retry for transient failures
- **Graceful Degradation**: Continue processing with partial data
- **Error Logging**: Comprehensive error tracking
- **Status Updates**: Update status to FAILED on errors

## Performance

### Processing Speed
- **Small Files**: < 1 second for 100 rows
- **Medium Files**: 2-5 seconds for 1000 rows
- **Large Files**: 10-30 seconds for 10000 rows

### Memory Usage
- **Efficient Processing**: Stream processing for large files
- **Memory Management**: Clean up temporary files
- **Database Optimization**: Use connection pooling

### Scalability
- **Horizontal Scaling**: Multiple lambda instances
- **Database Scaling**: MongoDB sharding, PostgreSQL read replicas
- **Caching**: Redis for frequently accessed data

## Monitoring

### Health Checks
```http
GET /health
```

Response:
```json
{
  "status": "healthy",
  "timestamp": "2025-01-23T10:30:00.000Z",
  "services": {
    "mongodb": "connected",
    "postgresql": "connected",
    "s3": "connected"
  }
}
```

### Metrics
- **Request Count**: Total requests processed
- **Processing Time**: Average processing time
- **Error Rate**: Percentage of failed requests
- **Database Performance**: Connection and query metrics

### Logs
- **Request Logs**: All incoming requests
- **Processing Logs**: Data processing steps
- **Error Logs**: Detailed error information
- **Performance Logs**: Processing time and memory usage

## Security

### Authentication
- **Bearer Tokens**: JWT-based authentication
- **Bypass Headers**: Super user and event bridge bypass
- **Token Validation**: Secure token verification

### Data Protection
- **Encryption**: Data encrypted in transit and at rest
- **Access Control**: Role-based access control
- **Audit Logging**: Complete audit trail

### Network Security
- **HTTPS**: All communications encrypted
- **IP Whitelisting**: Restrict access by IP
- **Rate Limiting**: Prevent abuse and DoS attacks

## Deployment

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
NODE_ENV=production
```

### Docker
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
EXPOSE 5000
CMD ["npm", "start"]
```

### AWS Lambda
Configure the service for AWS Lambda deployment with appropriate IAM roles and environment variables.
