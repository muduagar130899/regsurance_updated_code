# RegSurance Project Standards & Guidelines

## Context Management Rule
When the user says "update your cursor context", "update your context", or "update context", automatically update the relevant context file in `.cursor/rules/` folder based on the topic being discussed. Do not ask for confirmation - update the appropriate context file. If no specific context file exists for the topic, create a new one following the naming convention `##-topic-context.md` where `##` is the next sequential number. Context updates are documentation-only - do not make code changes.

## Code Style & Standards

### Ant Design (antd) UI Framework - REQUIRED FOR ALL FRONTEND UI
**Critical**: All new UI components MUST use Ant Design components and patterns.

#### Layout System
- **ALWAYS use `Row` and `Col`** from antd for layouts (never legacy div/space patterns)
- **Use `gutter` prop** on `Row` for spacing: `gutter={[horizontalGutter, verticalGutter]}`
  - Example: `gutter={[0, 24]}` for 24px vertical spacing, 0px horizontal
  - Use consistent gutter values: 16px, 24px, 32px (multiples of 8px)
- **Use `span` prop** on `Col` for column widths (1-24 grid system)
  - Example: `<Col span={24}>` for full width, `<Col span={12}>` for half width

#### Component Usage
- **Card**: Always use antd `Card` component: `import { Card } from 'antd'`
- **Layout**: Use `Row`/`Col` instead of `Space` for vertical/horizontal layouts
- **Forms**: Use antd Form components with `Row`/`Col` for field layouts
- **No Legacy Patterns**: Avoid `Space` for layouts, use `Row`/`Col` with gutter instead

#### Example Pattern
```tsx
import { Card, Row, Col, Input, Button } from 'antd';

<Card>
  <Row gutter={[0, 24]}>
    <Col span={24}>
      <Input />
    </Col>
    <Col span={24}>
      <Button>Submit</Button>
    </Col>
  </Row>
</Card>
```

### TypeScript Configuration
- Use strict TypeScript with proper type definitions
- Prefer interfaces over types for object shapes
- Use `any` only when absolutely necessary (use `unknown` with proper type guards)
- Always define return types for functions

### Naming Conventions
- **Files**: kebab-case (`process-material-category.ts`)
- **Functions**: camelCase (`processMaterialCategory`)
- **Constants**: UPPER_SNAKE_CASE (`SPECIAL_EMPTY_VALUES`)
- **Interfaces**: PascalCase with descriptive names (`ProcessResult`)
- **Variables**: camelCase with descriptive names

### Error Handling
- Always use try-catch blocks for async operations
- Provide meaningful error messages with context
- Use proper error types and interfaces
- Log errors with sufficient detail for debugging

### Notification & Error Handling System
- **Backend-Driven**: All notification metadata (type, heading, message) comes from backend
- **Centralized Constants**: Error messages in `common-library/constants/errorMessages.ts`, frontend notifications in `frontend/src/constants/notifications.ts`
- **Response Helpers**: Use `createErrorResponse()` and `createSuccessResponse()` from `common-library/helpers/responseHelpers.ts`
- **Frontend Pattern**: Only use `show()` method from `useNotification()`, never `error()`, `success()`, `warning()`, `info()`
- **No Extraction**: Frontend passes raw backend responses directly to `show()`, no extraction or transformation
- **See**: `.cursor/rules/09-notification-error-handling.md` for complete documentation

### Documentation
- Use JSDoc comments for all public functions
- Include parameter types, return types, and examples
- Document complex business logic with inline comments
- Keep README files updated with current functionality

## Architecture Principles

### Modularity
- Break down complex logic into smaller, focused functions
- Use dependency injection where appropriate
- Separate concerns (data processing, validation, formatting)
- Create reusable utility functions

### Centralization
- Common functionality should be in `common-library`
- Shared configurations in centralized files
- Consistent patterns across all processors
- Single source of truth for mappings and dictionaries

### Constants Management
- **NO HARDCODED VALUES**: Never hardcode string literals, enums, or magic values directly in code
- **Centralized Constants**: Define all constants in `common-library/constants/` directory
- **Constant File Pattern**: Create dedicated constant files (e.g., `skuTypes.ts`, `userRoles.ts`) for related constants
- **Export Pattern**: Export constants from `common-library/constants/index.ts` for easy importing
- **Usage**: Always import and use constants instead of hardcoded strings
- **Type Safety**: Use TypeScript `as const` and type definitions for type-safe constants

#### Example Pattern
```typescript
// ✅ GOOD: Define in common-library/constants/skuTypes.ts
export const SKU_SEARCH_TYPE = {
  SINGLE: 'SINGLE',
  MULTIPLE: 'MULTIPLE',
} as const;

export type SKUSearchType = typeof SKU_SEARCH_TYPE[keyof typeof SKU_SEARCH_TYPE];

// ✅ GOOD: Import and use
import { SKU_SEARCH_TYPE } from 'common-library';
const searchType = SKU_SEARCH_TYPE.MULTIPLE;

// ❌ BAD: Hardcoded values
const searchType = 'MULTIPLE';
```

#### When to Create Constants
- Enum-like values (e.g., 'SINGLE', 'MULTIPLE', 'SUPPLIER', 'VIEWER')
- Status values (e.g., 'PENDING', 'COMPLETED', 'FAILED')
- Configuration values that might change
- Magic strings used in multiple places
- Database enum values
- API response status codes
- Any string literal used in conditional logic or comparisons

### Route Organization
- **Single Responsibility**: Each route file handles one domain (users, uploads, data operations)
- **Clear Naming**: Use descriptive route names that indicate purpose (`all-uploads` vs `specific-uploads`)
- **Consolidation**: Consolidate related routes into single files to reduce complexity
- **Mount Points**: Routes can be mounted at multiple paths if they serve different purposes
- **Helper Functions**: Share common logic (like `getEffectiveUserID`) across related routes when needed
- **Route Structure**:
  - `backend/routes/users.js` - All user management (suppliers, end users)
  - `backend/routes/uploads.js` - All upload operations (file upload, documents, processed data)
  - `backend/routes/dataHandling.js` - Data operations (filtering, views)

### Authentication & Loading States
- **Initial Loading State**: Always start with `isLoading = true` to prevent UI flashes
- **User Data in Redux**: Set user data in Redux immediately after authentication (before navigation)
- **Role-Based Rendering**: Don't render UI until user roles are confirmed
- **Loading Screen**: Show proper loading spinner until authentication and role data is ready
- **SSO Callback**: Use dedicated callback route (`/auth/callback`) to handle SSO authentication flow
- **Prevent Glitches**: Check for user data and roles before rendering conditional UI elements

### Performance
- Use async/await for I/O operations
- Implement parallel processing where possible
- Cache expensive operations (dictionary loading)
- Optimize regex patterns and string operations

## File Organization

### Directory Structure
```
lambdas/process-data/src/
├── helpers/
│   ├── processors/                  # Individual field processors
│   ├── dictionaryMapping/           # Mappings and dictionaries
│   ├── dataMapping.ts               # Core processing logic
│   ├── headerMapping.ts             # Header transformation
│   ├── createErrorMapping.ts        # Error extraction and mapping
│   └── convertJSONToExcelBuffer.ts  # Excel file generation
├── routes/
│   └── cleanup-data.ts              # Unified data processing and error reporting
└── _scripts/                        # Build and utility scripts
```

### Import/Export Patterns
- Use named exports for better tree-shaking
- Group related imports together
- Use absolute imports for common-library
- Avoid circular dependencies

## Testing Standards

### Unit Testing
- Test individual processor functions
- Mock external dependencies
- Test edge cases and error conditions
- Maintain high test coverage

### Integration Testing
- Test complete data processing pipelines
- Verify cross-field logic works correctly
- Test with real data samples
- Validate output formats

## Security & Best Practices

### Data Handling
- Sanitize all input data
- Validate data types and ranges
- Handle special characters properly
- Log sensitive operations appropriately

### Environment Configuration
- Use environment variables for configuration
- Never commit secrets to version control
- Use proper .env file management
- Validate required environment variables

## Performance Guidelines

### Memory Management
- Clean up temporary files
- Avoid memory leaks in long-running processes
- Use streaming for large datasets
- Monitor memory usage

### Processing Efficiency
- Use efficient algorithms for data transformation
- Minimize string operations
- Cache frequently used data
- Optimize database queries

## Role-Based Access Control (RBAC)

### VIEWER Role Pattern
- **Data Filtering**: Always use `getEffectiveUserID()` helper function for VIEWER role support
- **Helper Logic**: Returns `createdByUserId` (supplier ID) for VIEWER users, otherwise returns user's own ID
- **View Storage**: Store user preferences with authenticated user ID (not effective ID) so each viewer has their own views
- **Data Access**: Filter data by supplier's ID (`createdByUserId`) for VIEWER users
- **UI Simplification**: VIEWER users see no sidebar, only Search & Download page at full width
- **Redirect Logic**: Automatically redirect VIEWER users to Search & Download on login

### Helper Function Pattern
```javascript
const getEffectiveUserID = async (req) => {
  if (req.isAuthenticated() && req.user) {
    const user = await User.findByPk(userId, {
      include: [{ model: UserRole, as: 'userRole' }]
    });
    
    if (user?.userRole?.role === 'VIEWER' && user.createdByUserId) {
      return user.createdByUserId; // Return supplier ID for VIEWER
    }
    return userId; // Return own ID for others
  }
  return null;
};
```
