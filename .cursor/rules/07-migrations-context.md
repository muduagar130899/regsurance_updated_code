# Database Migrations Context

## Overview
Database schema changes are managed through migrations. Automatic syncing has been removed - all schema changes must go through migrations.

## Configuration

### Migration Config Generation
- **Location**: `backend/config/generate-sequelize-config.mjs`
- **Purpose**: Auto-generates `database.cjs` from `common-library/config/postgres/config.ts`
- **Runs automatically**: Before each migration command (no manual step needed)

### Sequelize CLI Config
- **Location**: `backend/config/database.cjs` (auto-generated, do not edit manually)
- **Purpose**: CommonJS config file for sequelize-cli
- **Source**: Generated from common-library TypeScript config

### Sequelize RC
- **Location**: `backend/.sequelizerc`
- **Purpose**: Defines paths for sequelize-cli (config, models, migrations, seeders)

## Migration Files

### Location
- `backend/migrations/*.cjs` - All migration files use `.cjs` extension

### Current Migrations
1. `20250830000000-create-regsurance-users.cjs` - Creates regsurance users table
2. `20251008000000-merge-regsurance-users-to-users.cjs` - Merges regsurance users into users
3. `20251011000000-add-supplierid-to-users.cjs` - Adds supplierId column to users (idempotent)
4. `20251019000000-create-uploads.cjs` - Creates uploads table (idempotent)

### Migration Best Practices
- All migrations are **idempotent** (check before applying changes)
- Use `queryInterface.describeTable()` to check if tables/columns exist
- Always provide both `up` and `down` functions
- Table names use **lowercase** convention (users, admins, uploads)

## Commands

### Root Level (from repository root)
```bash
pnpm run migrate                  # Run migrations
pnpm run migrate:status          # Check migration status
pnpm run migrate:undo            # Rollback last migration
pnpm run migrate:undo:all        # Rollback all migrations
pnpm run migrate:cleanup-duplicates  # Remove duplicate .js entries
```

### Backend Level
All commands use `pnpm --filter backend` to run in backend workspace.

## Database Models

### Table Names (Lowercase)
- `users` - User table (model: `User`)
- `admins` - Admin table (model: `Admin`)
- `uploads` - Uploads table (model: `Upload`)
- `sessions` - Session table (model: `Session`)
- `SequelizeMeta` - Migration tracking table

### Model Definitions
- **Users**: `common-library/models/postgres/user.ts` - `tableName: 'users'`
- **Admins**: `common-library/models/postgres/users.ts` - `tableName: 'admins'`
- **Uploads**: `common-library/models/postgres/upload.ts` - `tableName: 'uploads'`

## Utility Scripts

### Check Migrations
- **Location**: `backend/scripts/check-migrations.mjs`
- **Purpose**: Shows completed migrations and database tables
- **Command**: `pnpm run migrate:status`

### Cleanup Duplicates
- **Location**: `backend/scripts/cleanup-duplicate-migrations.mjs`
- **Purpose**: Removes duplicate `.js` entries from SequelizeMeta (keeps `.cjs`)
- **Command**: `pnpm run migrate:cleanup-duplicates`

## Important Notes

1. **No Automatic Syncing**: `sequelize.sync()` removed from `backend/index.js`
2. **Config Auto-Generated**: `database.cjs` is generated before each migration command
3. **ES Module Support**: Migration files use `.cjs` extension for CommonJS compatibility
4. **Table Naming**: All tables use lowercase names (normalized from previous uppercase)
5. **Idempotent Migrations**: Safe to run multiple times - check before applying changes

## Documentation
- Migration guide: `_docs/migrations.md`

