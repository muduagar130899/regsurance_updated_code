# Troubleshooting Guide

## Overview
This document provides troubleshooting guidance for common issues in the data-cleaner lambda.

## Common Issues

### 1. File Download Failures
**Problem**: Cannot download file from S3.

**Symptoms**:
- S3 access denied errors
- File not found errors
- Network timeout errors
- Authentication failures

**Debug Steps**:
1. **Check S3 Credentials**:
   ```typescript
   console.log('S3 credentials:', {
     accessKey: !!process.env.AWS_ACCESS_KEY_ID,
     secretKey: !!process.env.AWS_SECRET_ACCESS_KEY,
     region: process.env.AWS_REGION,
     bucket: process.env.S3_BUCKET_NAME
   });
   ```

2. **Verify File Exists**:
   ```typescript
   try {
     const fileExists = await s3.headObject({
       Bucket: process.env.S3_BUCKET_NAME,
       Key: documentKey
     }).promise();
     console.log('File exists in S3');
   } catch (error) {
     console.error('File not found in S3:', error);
   }
   ```

3. **Test S3 Connection**:
   ```typescript
   try {
     await s3.listBuckets().promise();
     console.log('S3 connection successful');
   } catch (error) {
     console.error('S3 connection failed:', error);
   }
   ```

**Solutions**:
- Verify S3 credentials and permissions
- Check file exists in S3 bucket
- Test network connectivity
- Validate S3 configuration

### 2. Excel Parsing Errors
**Problem**: Cannot parse Excel file.

**Symptoms**:
- Invalid file format errors
- Parsing timeout errors
- Memory errors with large files
- Encoding issues

**Debug Steps**:
1. **Check File Format**:
   ```typescript
   console.log('File format:', {
     extension: path.extname(tempFilePath),
     size: fs.statSync(tempFilePath).size,
     exists: fs.existsSync(tempFilePath)
   });
   ```

2. **Test Excel Parsing**:
   ```typescript
   try {
     const workbook = XLSX.readFile(tempFilePath);
     console.log('Excel parsing successful');
   } catch (error) {
     console.error('Excel parsing failed:', error);
   }
   ```

3. **Validate File Content**:
   ```typescript
   console.log('Excel content:', {
     sheetNames: workbook.SheetNames,
     firstSheet: workbook.Sheets[workbook.SheetNames[0]]
   });
   ```

**Solutions**:
- Check file format and encoding
- Verify Excel file structure
- Test with sample files
- Check file permissions

### 3. Database Connection Issues
**Problem**: MongoDB or PostgreSQL connection failures.

**Symptoms**:
- Connection timeout errors
- Authentication failures
- Database not found errors
- Network connectivity issues

**Debug Steps**:
1. **Check Connection Strings**:
   ```typescript
   console.log('Database connections:', {
     mongodb: !!process.env.MONGODB_URI,
     postgres: !!process.env.POSTGRES_URI
   });
   ```

2. **Test MongoDB Connection**:
   ```typescript
   try {
     await verifyMongoDBConnection();
     console.log('MongoDB connection successful');
   } catch (error) {
     console.error('MongoDB connection failed:', error);
   }
   ```

3. **Test PostgreSQL Connection**:
   ```typescript
   try {
     await sequelize.authenticate();
     console.log('PostgreSQL connection successful');
   } catch (error) {
     console.error('PostgreSQL connection failed:', error);
   }
   ```

**Solutions**:
- Verify database connection strings
- Check database server status
- Validate authentication credentials
- Test network connectivity

### 4. Processing Failures
**Problem**: Data processing fails during execution.

**Symptoms**:
- Memory errors
- Processing timeout
- Invalid data format
- Processor errors

**Debug Steps**:
1. **Check Input Data**:
   ```typescript
   console.log('Input data:', {
     rows: data.length,
     headers: headers.length,
     sampleRow: data[0]
   });
   ```

2. **Test Individual Processors**:
   ```typescript
   try {
     const result = await processFieldName(rawValue, rowData, fieldName, displayName);
     console.log('Processor result:', result);
   } catch (error) {
     console.error('Processor failed:', error);
   }
   ```

3. **Monitor Memory Usage**:
   ```typescript
   console.log('Memory usage:', {
     used: process.memoryUsage().heapUsed,
     total: process.memoryUsage().heapTotal,
     external: process.memoryUsage().external
   });
   ```

**Solutions**:
- Check input data format
- Verify processor logic
- Test with sample data
- Review error logs

### 5. Email Sending Failures
**Problem**: Email notifications not sent.

**Symptoms**:
- SMTP connection errors
- Authentication failures
- Email delivery failures
- Template errors

**Debug Steps**:
1. **Check Email Configuration**:
   ```typescript
   console.log('Email config:', {
     host: process.env.EMAIL_HOST,
     port: process.env.EMAIL_PORT,
     user: process.env.EMAIL_USER
   });
   ```

2. **Test SMTP Connection**:
   ```typescript
   try {
     await transporter.verify();
     console.log('SMTP connection successful');
   } catch (error) {
     console.error('SMTP connection failed:', error);
   }
   ```

3. **Test Email Sending**:
   ```typescript
   try {
     await transporter.sendMail({
       from: process.env.EMAIL_FROM,
       to: process.env.EMAIL_TO,
       subject: 'Test Email',
       text: 'Test message'
     });
     console.log('Email sent successfully');
   } catch (error) {
     console.error('Email sending failed:', error);
   }
   ```

**Solutions**:
- Verify email configuration
- Check SMTP server status
- Validate authentication credentials
- Test email templates

## Debug Logging

### Enable Debug Logging
```typescript
// Add debug logging to data processing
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

### Log Levels
```typescript
// Error level logging
console.error('Error in data cleanup route:', error);
console.error('MongoDB connection failed:', error);
console.error('PostgreSQL connection failed:', error);
console.error('S3 download failed:', error);
console.error('Excel parsing failed:', error);

// Warning level logging
console.warn('Field mapping not found:', fieldName);
console.warn('Processor returned warning:', warning);

// Info level logging
console.log('Processing completed:', result);
console.log('Data processing info:', details);

// Debug level logging
console.debug('Detailed processing info:', details);
```

## Performance Issues

### Large Dataset Processing
**Problem**: Slow processing with large datasets.

**Solutions**:
- Process rows in batches
- Use efficient database queries
- Optimize memory usage
- Implement streaming processing

### Memory Usage
**Problem**: High memory usage with large files.

**Solutions**:
- Stream processing for large files
- Limit memory usage
- Use efficient data structures
- Monitor memory usage

### Database Performance
**Problem**: Slow database operations.

**Solutions**:
- Add database indexes
- Optimize query patterns
- Use connection pooling
- Monitor query performance

## Monitoring

### Health Checks
```typescript
// Add health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {
      mongodb: 'connected',
      postgresql: 'connected',
      s3: 'connected'
    }
  });
});
```

### Metrics Collection
```typescript
// Add metrics collection
const metrics = {
  requests: 0,
  processingTime: 0,
  errors: 0,
  memoryUsage: 0
};

// Update metrics
metrics.requests++;
metrics.processingTime += processingTime;
metrics.memoryUsage = process.memoryUsage().heapUsed;
```

### Error Tracking
```typescript
// Add error tracking
const errorTracker = {
  totalErrors: 0,
  errorTypes: {},
  errorFrequency: {}
};

// Track errors
errorTracker.totalErrors++;
errorTracker.errorTypes[errorType] = (errorTracker.errorTypes[errorType] || 0) + 1;
```

## Best Practices

### Error Handling
- Always validate input data
- Handle missing fields gracefully
- Provide meaningful error messages
- Log error processing details

### Performance
- Use efficient algorithms
- Cache frequently used data
- Optimize database queries
- Monitor resource usage

### Security
- Validate all inputs
- Use secure connections
- Protect sensitive data
- Implement access controls

### Testing
- Test with real data
- Validate error handling
- Test edge cases
- Monitor performance

## Getting Help

### Log Analysis
- Check application logs
- Analyze error patterns
- Monitor performance metrics
- Review database queries

### Support Resources
- Check documentation
- Review code examples
- Test with sample data
- Contact development team

### Common Solutions
- Restart the service
- Check configuration
- Verify data integrity
- Update dependencies
