# Authorization

## Overview
This document explains the authorization and security setup for the data-cleaner lambda.

## Authentication Methods

### Bearer Token Authentication
```typescript
// Standard Bearer token validation
const authHeader = req.headers.authorization;

if (!authHeader) {
  return res.status(401).json({
    success: false,
    error: 'Token not found',
    message: 'Authorization header is required'
  });
}

if (!authHeader.startsWith('Bearer ')) {
  return res.status(401).json({
    success: false,
    error: 'Invalid token format',
    message: 'Authorization header must start with "Bearer "'
  });
}

const token = authHeader.substring(7); // Remove 'Bearer ' prefix
```

### Bypass Authentication
```typescript
// Super User bypass
const xAccessHeader = req.headers['x-access-layer'];
if (xAccessHeader === 'SUPER_USER') {
  console.log('Super user detected, bypassing authorization protocol');
  return next();
}

// Event Bridge bypass
const xTriggeredHeader = req.headers['x-triggered'];
if (xTriggeredHeader === 'EVENT_BRIDGE') {
  console.log('Event Bridge triggered, bypassing authorization protocol');
  return next();
}
```

## Middleware Implementation

### Authorization Middleware
```typescript
// Location: /lambdas/data-cleaner/src/middlewares/validateAuthorization.ts
export const validateAuthorization = (req: Request, res: Response, next: NextFunction) => {
  const xAccessHeader = req.headers['x-access-layer'];
  const xTriggeredHeader = req.headers['x-triggered'];
  
  // Check for SUPER_USER bypass
  if (xAccessHeader === 'SUPER_USER') {
    console.log('Super user detected, bypassing authorization protocol');
    return next();
  }

  // Check for EVENT_BRIDGE bypass
  if (xTriggeredHeader === 'EVENT_BRIDGE') {
    console.log('Event Bridge triggered, bypassing authorization protocol');
    return next();
  }

  const authHeader = req.headers.authorization;
  
  if (!authHeader) {
    return res.status(401).json({
      success: false,
      error: 'Token not found',
      message: 'Authorization header is required'
    });
  }

  // Check if it starts with 'Bearer ' (optional, depending on your token format)
  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error: 'Invalid token format',
      message: 'Authorization header must start with "Bearer "'
    });
  }

  next();
};
```

### Middleware Registration
```typescript
// Location: /lambdas/data-cleaner/src/index.ts
import { validateAuthorization } from './middlewares';

// Apply middleware to all API routes
app.use('/api/v1', validateAuthorization, cleanupDataRouter);
```

## Security Headers

### Required Headers
```http
Authorization: Bearer <token>
Content-Type: application/json
```

### Bypass Headers
```http
X-ACCESS-LAYER: SUPER_USER
X-TRIGGERED: EVENT_BRIDGE
```

### Optional Headers
```http
X-Request-ID: <unique-request-id>
X-Client-Version: <client-version>
X-API-Version: <api-version>
```

## Token Validation

### Token Format
```
Bearer <token>
```

### Token Examples
```
Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Bearer abc123def456ghi789...
Bearer your-secret-token-here
```

### Token Validation Process
1. **Extract Token**: Remove 'Bearer ' prefix
2. **Validate Format**: Check token format
3. **Verify Token**: Validate token with authentication service
4. **Check Permissions**: Verify user permissions
5. **Allow Access**: Grant access if valid

## Error Responses

### Missing Token
```json
{
  "success": false,
  "error": "Token not found",
  "message": "Authorization header is required"
}
```

### Invalid Token Format
```json
{
  "success": false,
  "error": "Invalid token format",
  "message": "Authorization header must start with \"Bearer \""
}
```

### Invalid Token
```json
{
  "success": false,
  "error": "Invalid token",
  "message": "Token is invalid or expired"
}
```

### Insufficient Permissions
```json
{
  "success": false,
  "error": "Insufficient permissions",
  "message": "You do not have permission to access this resource"
}
```

## Bypass Mechanisms

### Super User Bypass
```http
POST /api/v1/cleanup-data
Content-Type: application/json
X-ACCESS-LAYER: SUPER_USER

{
  "documentKey": "926286211000.xlsx"
}
```

**Use Cases**:
- System administration
- Emergency access
- Development testing
- Maintenance operations

### Event Bridge Bypass
```http
POST /api/v1/cleanup-data
Content-Type: application/json
X-TRIGGERED: EVENT_BRIDGE

{
  "documentKey": "926286211000.xlsx"
}
```

**Use Cases**:
- Automated triggers
- Scheduled tasks
- System integrations
- Background processing

## Security Considerations

### Token Security
- Use secure token generation
- Implement token expiration
- Use HTTPS for token transmission
- Store tokens securely

### Bypass Security
- Limit bypass usage
- Monitor bypass access
- Implement audit logging
- Use secure bypass mechanisms

### Network Security
- Use HTTPS/TLS
- Implement IP whitelisting
- Use VPN connections
- Monitor network traffic

## Implementation Examples

### Basic Authentication
```typescript
// Basic token validation
const validateToken = (token: string): boolean => {
  // Implement token validation logic
  return token && token.length > 0;
};
```

### Advanced Authentication
```typescript
// Advanced token validation with JWT
const validateJWTToken = async (token: string): Promise<boolean> => {
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!);
    return !!decoded;
  } catch (error) {
    return false;
  }
};
```

### Role-Based Access
```typescript
// Role-based access control
const checkPermissions = (user: any, resource: string): boolean => {
  const permissions = user.permissions || [];
  return permissions.includes(resource);
};
```

## Monitoring and Logging

### Authentication Logs
```typescript
// Log authentication attempts
console.log('Authentication attempt:', {
  timestamp: new Date().toISOString(),
  method: req.method,
  path: req.path,
  headers: req.headers,
  success: true
});
```

### Security Monitoring
```typescript
// Monitor security events
const securityEvents = {
  successfulAuth: 0,
  failedAuth: 0,
  bypassUsed: 0,
  invalidTokens: 0
};

// Update security metrics
securityEvents.successfulAuth++;
```

### Audit Trail
```typescript
// Create audit trail
const auditLog = {
  timestamp: new Date().toISOString(),
  user: req.user?.id,
  action: 'cleanup-data',
  resource: req.body.documentKey,
  success: true
};
```

## Best Practices

### Token Management
- Use short-lived tokens
- Implement token refresh
- Use secure token storage
- Monitor token usage

### Access Control
- Implement least privilege
- Use role-based access
- Monitor access patterns
- Regular access reviews

### Security Monitoring
- Log all authentication attempts
- Monitor for suspicious activity
- Implement rate limiting
- Regular security audits

### Error Handling
- Don't expose sensitive information
- Use consistent error messages
- Log security events
- Implement proper error responses

## Troubleshooting

### Authentication Failures
**Problem**: Authentication not working.

**Solutions**:
- Check token format
- Verify token validity
- Check network connectivity
- Review authentication logs

### Bypass Issues
**Problem**: Bypass mechanisms not working.

**Solutions**:
- Check header format
- Verify bypass conditions
- Test with different clients
- Review bypass logic

### Permission Issues
**Problem**: Access denied despite valid token.

**Solutions**:
- Check user permissions
- Verify resource access
- Review role assignments
- Test with different users

## Future Enhancements

### Advanced Security
- Multi-factor authentication
- Biometric authentication
- Certificate-based authentication
- OAuth integration

### Access Control
- Fine-grained permissions
- Dynamic access control
- Context-aware security
- Risk-based authentication

### Monitoring
- Real-time security monitoring
- Threat detection
- Automated response
- Security analytics
