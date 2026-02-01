# S3 Integration

## Overview
This document explains the S3 integration setup for the data-cleaner lambda, including file storage and retrieval operations.

## S3 Configuration

### Environment Variables
```env
# AWS S3 Configuration
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
AWS_REGION=us-east-1
S3_BUCKET_NAME=your-bucket-name
```

### AWS SDK Setup
```typescript
import AWS from 'aws-sdk';

// Configure AWS SDK
AWS.config.update({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION
});

const s3 = new AWS.S3();
```

## File Operations

### Download File from S3
```typescript
// Download file from S3
const downloadFileFromS3 = async (documentKey: string): Promise<string> => {
  try {
    console.log(`Downloading file from S3: ${documentKey}`);
    
    const params = {
      Bucket: process.env.S3_BUCKET_NAME,
      Key: documentKey
    };
    
    const data = await s3.getObject(params).promise();
    
    // Create temporary file
    const tempFilePath = path.join(os.tmpdir(), `${documentKey}-${Date.now()}.xlsx`);
    fs.writeFileSync(tempFilePath, data.Body as Buffer);
    
    console.log(`File downloaded to: ${tempFilePath}`);
    return tempFilePath;
  } catch (error) {
    console.error('S3 download failed:', error);
    throw new Error(`Failed to download file from S3: ${error.message}`);
  }
};
```

### Upload File to S3
```typescript
// Upload file to S3
const uploadFileToS3 = async (filePath: string, key: string): Promise<string> => {
  try {
    console.log(`Uploading file to S3: ${key}`);
    
    const fileContent = fs.readFileSync(filePath);
    
    const params = {
      Bucket: process.env.S3_BUCKET_NAME,
      Key: key,
      Body: fileContent,
      ContentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    };
    
    const result = await s3.upload(params).promise();
    
    console.log(`File uploaded to S3: ${result.Location}`);
    return result.Location;
  } catch (error) {
    console.error('S3 upload failed:', error);
    throw new Error(`Failed to upload file to S3: ${error.message}`);
  }
};
```

### Delete File from S3
```typescript
// Delete file from S3
const deleteFileFromS3 = async (key: string): Promise<void> => {
  try {
    console.log(`Deleting file from S3: ${key}`);
    
    const params = {
      Bucket: process.env.S3_BUCKET_NAME,
      Key: key
    };
    
    await s3.deleteObject(params).promise();
    
    console.log(`File deleted from S3: ${key}`);
  } catch (error) {
    console.error('S3 delete failed:', error);
    throw new Error(`Failed to delete file from S3: ${error.message}`);
  }
};
```

## File Processing

### Temporary File Management
```typescript
// Create temporary file
const createTempFile = (documentKey: string): string => {
  const tempFilePath = path.join(os.tmpdir(), `${documentKey}-${Date.now()}.xlsx`);
  return tempFilePath;
};

// Delete temporary file
const deleteTempFile = (filePath: string): void => {
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      console.log(`Temporary file deleted: ${filePath}`);
    }
  } catch (error) {
    console.error('Failed to delete temporary file:', error);
  }
};
```

### File Validation
```typescript
// Validate file format
const validateFileFormat = (filePath: string): boolean => {
  const validExtensions = ['.xlsx', '.xls'];
  const fileExtension = path.extname(filePath).toLowerCase();
  
  if (!validExtensions.includes(fileExtension)) {
    throw new Error(`Invalid file format: ${fileExtension}. Only Excel files are supported.`);
  }
  
  return true;
};

// Check file size
const checkFileSize = (filePath: string, maxSizeMB: number = 50): boolean => {
  const stats = fs.statSync(filePath);
  const fileSizeMB = stats.size / (1024 * 1024);
  
  if (fileSizeMB > maxSizeMB) {
    throw new Error(`File size too large: ${fileSizeMB.toFixed(2)}MB. Maximum allowed: ${maxSizeMB}MB.`);
  }
  
  return true;
};
```

## Error Handling

### S3 Error Handling
```typescript
// Handle S3 errors
const handleS3Error = (error: any): Error => {
  if (error.code === 'NoSuchKey') {
    return new Error(`File not found in S3: ${error.message}`);
  } else if (error.code === 'AccessDenied') {
    return new Error(`Access denied to S3 bucket: ${error.message}`);
  } else if (error.code === 'NoSuchBucket') {
    return new Error(`S3 bucket not found: ${error.message}`);
  } else {
    return new Error(`S3 error: ${error.message}`);
  }
};
```

### File Processing Error Handling
```typescript
// Handle file processing errors
const handleFileProcessingError = (error: any): Error => {
  if (error.code === 'ENOENT') {
    return new Error(`File not found: ${error.message}`);
  } else if (error.code === 'EACCES') {
    return new Error(`Permission denied: ${error.message}`);
  } else if (error.code === 'EMFILE') {
    return new Error(`Too many open files: ${error.message}`);
  } else {
    return new Error(`File processing error: ${error.message}`);
  }
};
```

## Performance Optimization

### Streaming Downloads
```typescript
// Stream large files from S3
const streamFileFromS3 = async (documentKey: string): Promise<Readable> => {
  try {
    const params = {
      Bucket: process.env.S3_BUCKET_NAME,
      Key: documentKey
    };
    
    const stream = s3.getObject(params).createReadStream();
    return stream;
  } catch (error) {
    console.error('S3 stream failed:', error);
    throw new Error(`Failed to stream file from S3: ${error.message}`);
  }
};
```

### Parallel Processing
```typescript
// Process multiple files in parallel
const processMultipleFiles = async (documentKeys: string[]): Promise<string[]> => {
  try {
    const downloadPromises = documentKeys.map(key => downloadFileFromS3(key));
    const tempFilePaths = await Promise.all(downloadPromises);
    
    return tempFilePaths;
  } catch (error) {
    console.error('Parallel processing failed:', error);
    throw new Error(`Failed to process multiple files: ${error.message}`);
  }
};
```

### Memory Management
```typescript
// Efficient memory usage for large files
const processLargeFile = async (documentKey: string): Promise<void> => {
  let tempFilePath: string | null = null;
  
  try {
    // Download file
    tempFilePath = await downloadFileFromS3(documentKey);
    
    // Process file in chunks
    const chunkSize = 1000; // Process 1000 rows at a time
    const data = parseExcelFile(tempFilePath);
    
    for (let i = 0; i < data.length; i += chunkSize) {
      const chunk = data.slice(i, i + chunkSize);
      await processChunk(chunk);
    }
  } finally {
    // Clean up temporary file
    if (tempFilePath) {
      deleteTempFile(tempFilePath);
    }
  }
};
```

## Security Considerations

### Access Control
```typescript
// Implement S3 access control
const s3Params = {
  Bucket: process.env.S3_BUCKET_NAME,
  Key: documentKey,
  ACL: 'private', // Ensure files are private
  ServerSideEncryption: 'AES256' // Encrypt files at rest
};
```

### File Validation
```typescript
// Validate file before processing
const validateFile = (filePath: string): boolean => {
  // Check file extension
  const validExtensions = ['.xlsx', '.xls'];
  const fileExtension = path.extname(filePath).toLowerCase();
  
  if (!validExtensions.includes(fileExtension)) {
    throw new Error(`Invalid file format: ${fileExtension}`);
  }
  
  // Check file size
  const maxSizeMB = 50;
  const stats = fs.statSync(filePath);
  const fileSizeMB = stats.size / (1024 * 1024);
  
  if (fileSizeMB > maxSizeMB) {
    throw new Error(`File size too large: ${fileSizeMB.toFixed(2)}MB`);
  }
  
  // Check file content
  try {
    const workbook = XLSX.readFile(filePath);
    if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
      throw new Error('Invalid Excel file: No sheets found');
    }
  } catch (error) {
    throw new Error(`Invalid Excel file: ${error.message}`);
  }
  
  return true;
};
```

## Monitoring

### S3 Metrics
```typescript
// Track S3 operations
const s3Metrics = {
  downloads: 0,
  uploads: 0,
  deletes: 0,
  errors: 0,
  totalSize: 0
};

// Update metrics
s3Metrics.downloads++;
s3Metrics.totalSize += fileSize;
```

### File Processing Metrics
```typescript
// Track file processing
const fileMetrics = {
  filesProcessed: 0,
  totalRows: 0,
  processingTime: 0,
  errors: 0
};

// Update metrics
fileMetrics.filesProcessed++;
fileMetrics.totalRows += data.length;
fileMetrics.processingTime += processingTime;
```

## Troubleshooting

### Common Issues

#### 1. S3 Access Denied
**Problem**: Cannot access S3 bucket.

**Solutions**:
- Check AWS credentials
- Verify bucket permissions
- Check IAM policies
- Test with AWS CLI

#### 2. File Not Found
**Problem**: File not found in S3.

**Solutions**:
- Verify file exists in S3
- Check file path and key
- Test with S3 console
- Verify bucket name

#### 3. Large File Processing
**Problem**: Memory issues with large files.

**Solutions**:
- Use streaming processing
- Process files in chunks
- Increase memory limits
- Use efficient algorithms

#### 4. Network Timeouts
**Problem**: S3 operations timing out.

**Solutions**:
- Increase timeout values
- Check network connectivity
- Use retry logic
- Monitor S3 service status

### Debug Logging
```typescript
// Add debug logging for S3 operations
console.log('S3 operation:', {
  operation: 'download',
  bucket: process.env.S3_BUCKET_NAME,
  key: documentKey,
  timestamp: new Date().toISOString()
});

console.log('File processing:', {
  filePath: tempFilePath,
  fileSize: fs.statSync(tempFilePath).size,
  extension: path.extname(tempFilePath)
});
```

## Best Practices

### File Management
- Use temporary files for processing
- Clean up temporary files after processing
- Implement file size limits
- Validate file formats

### Performance
- Use streaming for large files
- Implement parallel processing
- Cache frequently accessed files
- Monitor memory usage

### Security
- Encrypt files at rest
- Use private S3 buckets
- Implement access controls
- Validate file content

### Error Handling
- Handle S3 errors gracefully
- Implement retry logic
- Log detailed error information
- Provide meaningful error messages
