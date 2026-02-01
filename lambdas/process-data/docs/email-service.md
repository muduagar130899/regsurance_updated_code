# Email Service

## Overview
This document explains the email service configuration and usage in the data-cleaner lambda.

## Email Configuration

### Environment Variables
```env
# Email Configuration
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
EMAIL_FROM=your-email@gmail.com
EMAIL_TO=recipient@example.com
```

### SMTP Configuration
```typescript
// Email transporter configuration
const transporter = nodemailer.createTransporter({
  host: process.env.EMAIL_HOST,
  port: parseInt(process.env.EMAIL_PORT || '587'),
  secure: false, // true for 465, false for other ports
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});
```

## Email Templates

### Data Cleanup Confirmation Template
```typescript
// Data cleanup completion email template
const dataCleanupConfirmationTemplate = (recordsProcessed: number) => {
  return {
    subject: `Data Cleanup Completed - ${recordsProcessed} records processed`,
    html: `
      <h2>Data Cleanup Completed Successfully</h2>
      <p>Your data has been processed and cleaned successfully.</p>
      <p><strong>Records Processed:</strong> ${recordsProcessed}</p>
      <p><strong>Status:</strong> Completed</p>
      <p><strong>Completed On:</strong> ${new Date().toISOString()}</p>
      <p>Thank you for using the RegSurance data cleaning service.</p>
    `,
    text: `
      Data Cleanup Completed Successfully
      
      Records Processed: ${recordsProcessed}
      Status: Completed
      Completed On: ${new Date().toISOString()}
      
      Thank you for using the RegSurance data cleaning service.
    `
  };
};
```

### Email Sending Function
```typescript
// Send data cleanup confirmation email
const sendDataCleanupConfirmation = async (
  to: string,
  recordsProcessed: number
) => {
  const template = dataCleanupConfirmationTemplate(recordsProcessed);
  
  const mailOptions = {
    from: process.env.EMAIL_FROM,
    to: to,
    subject: template.subject,
    html: template.html,
    text: template.text
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log('Data cleanup confirmation email sent successfully');
  } catch (error) {
    console.error('Failed to send data cleanup confirmation email:', error);
    throw error;
  }
};
```

## Email Service Integration

### Service Setup
```typescript
// Email service configuration
import { sendDataCleanupConfirmation } from '@common-library';

// Send email after data processing
console.log('Sending cleanup completion email...');
await sendDataCleanupConfirmation(
  GLOBAL_ENV.EMAIL.USER,
  data.length
);
```

### Error Handling
```typescript
// Email sending error handling
try {
  await sendDataCleanupConfirmation(recipient, recordsProcessed);
  console.log('Data cleanup confirmation email sent successfully');
} catch (error) {
  console.error('Failed to send data cleanup confirmation email:', error);
  // Handle email sending failure
}
```

## Email Templates

### Basic Template
```html
<!DOCTYPE html>
<html>
<head>
  <title>Data Cleanup Completed</title>
</head>
<body>
  <h2>Data Cleanup Completed Successfully</h2>
  <p>Your data has been processed and cleaned successfully.</p>
  <p><strong>Records Processed:</strong> {{recordsProcessed}}</p>
  <p><strong>Status:</strong> Completed</p>
  <p><strong>Completed On:</strong> {{timestamp}}</p>
  <p>Thank you for using the RegSurance data cleaning service.</p>
</body>
</html>
```

### Advanced Template
```html
<!DOCTYPE html>
<html>
<head>
  <title>Data Cleanup Completed</title>
  <style>
    body { font-family: Arial, sans-serif; }
    .header { background-color: #f0f0f0; padding: 20px; }
    .content { padding: 20px; }
    .footer { background-color: #f0f0f0; padding: 10px; text-align: center; }
    .success { color: #28a745; }
    .info { color: #17a2b8; }
  </style>
</head>
<body>
  <div class="header">
    <h2>Data Cleanup Completed Successfully</h2>
  </div>
  <div class="content">
    <p class="success">✅ Your data has been processed and cleaned successfully.</p>
    <p><strong>Records Processed:</strong> {{recordsProcessed}}</p>
    <p><strong>Status:</strong> <span class="success">Completed</span></p>
    <p><strong>Completed On:</strong> {{timestamp}}</p>
    <p class="info">📊 Your processed data is now available in the system.</p>
  </div>
  <div class="footer">
    <p>This is an automated message from the RegSurance Data Cleaner.</p>
  </div>
</body>
</html>
```

## Email Configuration Examples

### Gmail Configuration
```env
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
```

### Outlook Configuration
```env
EMAIL_HOST=smtp-mail.outlook.com
EMAIL_PORT=587
EMAIL_USER=your-email@outlook.com
EMAIL_PASS=your-password
```

### Custom SMTP Configuration
```env
EMAIL_HOST=mail.yourdomain.com
EMAIL_PORT=587
EMAIL_USER=noreply@yourdomain.com
EMAIL_PASS=your-password
```

## Security Considerations

### Authentication
- Use app-specific passwords for Gmail
- Enable 2-factor authentication
- Use secure connection (TLS/SSL)
- Rotate passwords regularly

### Data Protection
- Encrypt sensitive email content
- Use secure email providers
- Implement email validation
- Monitor email delivery

### Best Practices
- Use environment variables for credentials
- Implement email rate limiting
- Validate email addresses
- Handle email failures gracefully

## Troubleshooting

### SMTP Connection Issues
**Problem**: Cannot connect to SMTP server.

**Solutions**:
- Check SMTP server settings
- Verify authentication credentials
- Test network connectivity
- Check firewall settings

### Email Delivery Issues
**Problem**: Emails not being delivered.

**Solutions**:
- Check spam folders
- Verify recipient email addresses
- Test with different email providers
- Check email server logs

### Template Issues
**Problem**: Email templates not rendering correctly.

**Solutions**:
- Verify HTML syntax
- Test with different email clients
- Check template variables
- Validate email content

## Monitoring

### Email Metrics
```typescript
// Track email sending metrics
const emailMetrics = {
  totalSent: 0,
  totalFailed: 0,
  averageSize: 0,
  deliveryTime: 0
};

// Update metrics
emailMetrics.totalSent++;
emailMetrics.averageSize = (emailMetrics.averageSize + emailSize) / 2;
```

### Error Tracking
```typescript
// Track email errors
const emailErrors = {
  connectionErrors: 0,
  authenticationErrors: 0,
  deliveryErrors: 0,
  templateErrors: 0
};

// Update error counts
emailErrors.connectionErrors++;
```

### Health Checks
```typescript
// Email service health check
const checkEmailService = async () => {
  try {
    await transporter.verify();
    return { status: 'healthy', service: 'email' };
  } catch (error) {
    return { status: 'unhealthy', service: 'email', error: error.message };
  }
};
```

## Best Practices

### Email Design
- Use clear, concise subject lines
- Include relevant information in body
- Use professional formatting
- Test with different email clients

### Performance
- Use efficient email generation
- Optimize email content
- Implement email queuing
- Monitor delivery performance

### Security
- Validate all inputs
- Sanitize email content
- Use secure connections
- Implement access controls

### Maintenance
- Monitor email delivery
- Update email templates
- Test email functionality
- Review email logs
