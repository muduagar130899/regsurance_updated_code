# Database Integration

## Overview
This document explains the database integration setup for the data-cleaner lambda, including MongoDB and PostgreSQL connections.

## Database Architecture

### Hybrid Database Setup
- **MongoDB**: Primary storage for processed data with full structure
- **PostgreSQL**: Status tracking and metadata management
- **Dual Status Updates**: Both databases maintain consistent status

### Connection Management
- **MongoDB**: Direct connection using Mongoose
- **PostgreSQL**: Connection using Sequelize
- **Connection Pooling**: Efficient connection management
- **Error Handling**: Graceful connection failure handling

## MongoDB Integration

### Connection Setup
```typescript
// MongoDB connection configuration
const connectMongoDB = async (): Promise<void> => {
  try {
    await mongoose.connect(process.env.MONGODB_URI!, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log(`✅ MongoDB connection has been established successfully.`);
  } catch (error: any) {
    console.error('❌ MongoDB connection failed:', error.message);
    process.exit(1);
  }
};
```

### Connection Verification
```typescript
const verifyMongoDBConnection = async (): Promise<{ success: boolean; error?: any }> => {
  try {
    await connectMongoDB();
    console.log(`✅ MongoDB connection has been established successfully.`);
    return { success: true };
  } catch (error: any) {
    console.error('❌ MongoDB connection failed:', error);
    const formattedError = new Error('MongoDB connection failed');
    (formattedError as any).details = 'Cannot establish MongoDB connection. Please ensure MongoDB is running and accessible.';
    (formattedError as any).suggestion = 'Please check: 1) MongoDB server is running, 2) Connection credentials are correct, 3) Network connectivity to MongoDB';
    (formattedError as any).originalError = error.message || 'Unknown MongoDB error';
    (formattedError as any).status = 500;
    throw formattedError;
  }
};
```

### Data Storage
```typescript
// Store processed data in MongoDB
const uploadData = {
  userID,
  documentKey,
  processingStatus: 'PROCESSING' as const,
  headers: {
    headersMapped: Object.keys(structuredHeaderMapping).length,
    original: headers,
    standardizedHeaders: standardizedHeaders,
    structuredMapping: structuredHeaderMapping
  },
  processedData: {
    recordsProcessed: data.length,
    original: data,
    processed: processedData
  }
};

await addDataToUploadCollection.create(uploadData);
```

## PostgreSQL Integration

### Connection Setup
```typescript
// PostgreSQL connection using Sequelize
const sequelize = new Sequelize(process.env.POSTGRES_URI!, {
  dialect: 'postgres',
  logging: false,
  pool: {
    max: 5,
    min: 0,
    acquire: 30000,
    idle: 10000
  }
});
```

### User Lookup
```typescript
// Get userID from PostgreSQL using documentKey
const uploadRecord = await updatePostgresDBStatus.findOne({
  where: { key_name: documentKey },
  attributes: ['user_id']
});

const userID = uploadRecord.getDataValue('user_id');
```

### Status Updates
```typescript
// Update PostgreSQL status to COMPLETED (after email is sent)
await updatePostgresDBStatus.update(
  { processing_status: 'COMPLETED' },
  { where: { key_name: documentKey } }
);
```

## Data Models

### MongoDB Model
```typescript
// Location: /common-library/models/mongoUpload.ts
export interface IUploadToMongo extends Document {
  userID: number;
  documentKey: string;
  processingStatus: 'PROCESSING' | 'FAILED' | 'COMPLETED';
  headers: {
    headersMapped: number;
    original: string[];
    standardizedHeaders: string[];
    structuredMapping: Record<string, { original: string; refined: string; }>;
  };
  processedData: {
    recordsProcessed: number;
    original: any[];
    processed: {
      processed: boolean;
      data: Array<{
        rowIndex: number;
        data: Record<string, any>;
        errors: string[];
        warnings: string[];
        info: string[];
      }>;
    };
  };
  createdAt: Date;
  updatedAt: Date;
}
```

### PostgreSQL Model
```typescript
// Location: /common-library/models/postgreUpload.ts
export default (sequelize: Sequelize) => {
  const Upload = sequelize.define(
    'Upload',
    {
      id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true, allowNull: false },
      user_id: { type: DataTypes.BIGINT, allowNull: false, references: { model: 'Users', key: 'id' } },
      key_name: { type: DataTypes.STRING, allowNull: false, comment: 'S3 object key for the uploaded file' },
      processing_status: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: 'PROCESSING',
        comment: 'Status of file processing (PROCESSING, FAILED, COMPLETED)',
      },
      s3_meta: { type: DataTypes.JSON, allowNull: false, comment: 'S3 metadata' },
    },
    {
      tableName: 'uploads',
      timestamps: true,
      createdAt: 'created_at',
      updatedAt: 'updated_at',
      indexes: [{ fields: ['user_id'] }, { fields: ['processing_status'] }, { fields: ['created_at'] }],
    }
  );
  return Upload;
};
```

## Status Flow

### Status Progression
1. **PROCESSING** → Data cleaning in progress (MongoDB: set when lambda starts)
2. **COMPLETED** → Email sent (error report or confirmation) - final success state
3. **FAILED** → If any step fails during processing

### Dual Status Updates
```typescript
// Update both databases to COMPLETED (after email is sent)
// Step 1: Update PostgreSQL
await updatePostgresDBStatus.update(
  { processing_status: 'COMPLETED' },
  { where: { key_name: documentKey } }
);

// Step 2: Update MongoDB
await addDataToUploadCollection.updateOne(
  { userID: userID, documentKey: documentKey },
  { $set: { processingStatus: 'COMPLETED' } }
);
```

## Connection Management

### Connection Pooling
```typescript
// PostgreSQL connection pool configuration
const sequelize = new Sequelize(process.env.POSTGRES_URI!, {
  dialect: 'postgres',
  pool: {
    max: 5,        // Maximum number of connections
    min: 0,         // Minimum number of connections
    acquire: 30000, // Maximum time to get connection
    idle: 10000     // Maximum idle time
  }
});
```

### Error Handling
```typescript
// MongoDB connection error handling
try {
  await connectMongoDB();
} catch (error) {
  console.error('MongoDB connection failed:', error);
  // Handle connection failure
}

// PostgreSQL connection error handling
try {
  await sequelize.authenticate();
} catch (error) {
  console.error('PostgreSQL connection failed:', error);
  // Handle connection failure
}
```

## Environment Configuration

### Required Environment Variables
```env
# MongoDB Configuration
MONGODB_URI=mongodb://localhost:27017/regsurance

# PostgreSQL Configuration
POSTGRES_URI=postgresql://user:password@localhost:5432/regsurance

# Server Configuration
PORT=5000
NODE_ENV=production
```

### Connection String Examples
```env
# MongoDB
MONGODB_URI=mongodb://localhost:27017/regsurance
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/regsurance

# PostgreSQL
POSTGRES_URI=postgresql://user:password@localhost:5432/regsurance
POSTGRES_URI=postgresql://user:password@host:5432/regsurance?sslmode=require
```

## Performance Optimization

### Database Indexes
```typescript
// MongoDB indexes
uploadSchema.index({ userID: 1, documentKey: 1 });
uploadSchema.index({ 'processedData.processed.data.product_sku': 1 });

// PostgreSQL indexes
indexes: [
  { fields: ['user_id'] },
  { fields: ['processing_status'] },
  { fields: ['created_at'] }
]
```

### Query Optimization
```typescript
// Efficient MongoDB query
const mongoRecord = await addDataToUploadCollection.findOne({
  userID: userID,
  documentKey: documentKey
}).select('userID documentKey processingStatus headers processedData');

// Efficient PostgreSQL query
const uploadRecord = await updatePostgresDBStatus.findOne({
  where: { key_name: documentKey },
  attributes: ['user_id']
});
```

## Troubleshooting

### Connection Issues
**Problem**: Database connection failures.

**Solutions**:
- Check connection strings
- Verify database server status
- Validate authentication credentials
- Test network connectivity

### Performance Issues
**Problem**: Slow database queries.

**Solutions**:
- Add database indexes
- Optimize query patterns
- Use connection pooling
- Monitor query performance

### Data Consistency
**Problem**: Inconsistent data between databases.

**Solutions**:
- Implement transaction handling
- Use atomic operations
- Monitor data synchronization
- Implement data validation

## Security Considerations

### Connection Security
- Use encrypted connections (SSL/TLS)
- Implement authentication
- Secure connection strings
- Monitor connection attempts

### Data Protection
- Encrypt sensitive data
- Implement access controls
- Use secure queries
- Monitor data access

### Best Practices
- Use connection pooling
- Implement timeout handling
- Monitor connection health
- Implement retry logic
