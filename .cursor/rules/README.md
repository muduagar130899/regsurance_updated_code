# RegSurance Cursor Rules

This directory contains modular cursor context files for the RegSurance project. Each file focuses on a specific aspect of the codebase to provide comprehensive context for AI assistance.

## File Structure

### 📋 [01-project-standards.md](./01-project-standards.md)
**Project Standards & Guidelines**
- Code style and TypeScript configuration
- Naming conventions and error handling
- Architecture principles (modularity, centralization, performance)
- File organization and import/export patterns
- Testing standards and security best practices

### 🏗️ [02-folder-structure.md](./02-folder-structure.md)
**Folder Structure & Understanding**
- Complete project directory structure
- Common library organization
- Data cleaner lambda structure
- Backend and frontend organization
- Key integration points and file naming conventions

### ⚙️ [03-data-processing-logic.md](./03-data-processing-logic.md)
**Data Processing Logic & Patterns**
- Core processing architecture and data flow
- Header mapping system and processor patterns
- Cross-field logic implementation
- Dictionary mapping system and validation patterns
- Spell checking integration and error handling
- Performance optimization techniques

### 🚀 [04-current-context.md](./04-current-context.md)
**Current Development Context**
- Recent implementations and latest updates
- Cross-field material category logic
- PascalCase handling and empty value standardization
- Complete processor inventory (34 processors)
- Centralized configuration and common library integration
- Current development status and next steps

### 🔎 [06-search-download-context.md](./06-search-download-context.md)
**SearchDownload Single SKU Pivot**
- API response shape with matchingRows
- Summary rules (SKU, Name, Assembly from first row)
- Pivot logic (Packaging Level axis, duplicate header collapse)
- Value resolution via structuredMapping

### 🗄️ [07-migrations-context.md](./07-migrations-context.md)
**Database Migrations System**
- Migration configuration and setup
- Migration file structure and best practices
- Commands and utility scripts
- Database model table naming conventions
- Automatic config generation from common-library

### 🔍 [08-recent-searches-context.md](./08-recent-searches-context.md)
**Recent Searches Feature**
- Database schema and PostgreSQL model
- FIFO logic for maintaining 5 searches per user
- Backend API endpoints (save & fetch)
- Frontend Recent Searches page implementation
- Search & Download integration with tab auto-selection
- Query parameter handling and duplicate prevention
- Constants management (SKU_SEARCH_TYPE)
- Sidebar integration and routing

### 🔔 [09-notification-error-handling.md](./09-notification-error-handling.md)
**Notification & Error Handling System**
- Backend-driven notification architecture
- Centralized error messages and notification constants
- Response helper functions (createErrorResponse, createSuccessResponse)
- Frontend notification component with single show() method
- Backend and frontend usage patterns
- Rules and best practices
- Migration checklist and examples

## Usage

These files provide comprehensive context for:
- **Code Generation**: Understanding project patterns and standards
- **Debugging**: Knowing the current implementation state
- **Feature Development**: Following established patterns
- **Refactoring**: Maintaining consistency across the codebase

## Maintenance

- Update `04-current-context.md` when implementing new features
- Update `03-data-processing-logic.md` when adding new processing patterns
- Update `02-folder-structure.md` when changing project structure
- Update `01-project-standards.md` when evolving coding standards

### Important Rule for Context Updates
**When user asks to "update cursor context" or "update context" or "update your cursor context":**
- **Automatically update the relevant context file** in `.cursor/rules/` folder
- **Do not ask for confirmation** - update the appropriate context file based on the topic being discussed
- **If no specific context file exists** for the topic, create a new one following the naming convention `##-topic-context.md` where `##` is the next sequential number
- **ONLY update the context/documentation files** (`.cursor/rules/*.md`)
- **DO NOT make code changes** to implementation files
- Context updates are for documentation purposes only
- If code changes are needed, they should be requested separately

## Quick Reference

### Key Files to Know
- **Data Processing**: `lambdas/data-cleaner/src/helpers/dataMapping.ts`
- **Cross-Field Logic**: `processMaterialCategory` case in dataMapping.ts
- **Processors**: `lambdas/data-cleaner/src/helpers/processors/`
- **Dictionaries**: `lambdas/data-cleaner/src/helpers/dictionaryMapping/`
- **Common Library**: `common-library/` (shared utilities)

### Current Focus Areas
- ✅ Cross-field material category extraction
- ✅ PascalCase handling for text fields
- ✅ Conditional logging optimization
- ✅ Component Weight complex text validation
- ✅ Empty value message standardization
- ✅ MongoDB data storage integration
- ✅ Backend API endpoints for data retrieval
- ✅ SKU filtering and user upload management
- ✅ Recent Searches feature with FIFO logic
- ✅ Constants management system
- 🔄 Performance optimization for large datasets
- 📋 Additional cross-field logic patterns

### Recent Achievements
- Implemented 34 comprehensive field processors
- Added cross-field logic for material category extraction
- Centralized dictionary mappings and configurations
- Optimized logging to only show actual transformations
- Integrated common library services (email, S3, database)
- Enhanced Component Weight processor with complex text validation
- Standardized empty value messages across all processors
- **NEW**: MongoDB data storage with hybrid database architecture
- **NEW**: Backend API endpoints for SKU filtering and user data management
- **NEW**: MongoDB connection verification with error handling
- **NEW**: Complete data retrieval system with all SKUs extraction
- **NEW**: Recent Searches feature with PostgreSQL storage and FIFO logic
- **NEW**: Constants management system (SKU_SEARCH_TYPE) in common-library
- **NEW**: Tab auto-selection based on search type (single vs multiple SKU)
