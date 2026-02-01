# Database Migrations

## Overview
Migrations manage PostgreSQL database schema changes in a versioned, controlled way.

## Commands (For New Env Setup)

- **Generate config** - Manually regenerate database config from common-library
  ```bash
  pnpm run migrate:generate-config
  ```

- **Check status** - View applied migrations and database tables
  ```bash
  pnpm run migrate:status
  ```

- **Run migrations** - Apply pending migrations
  ```bash
  pnpm run migrate
  ```

- **Undo last migration** - Rollback most recent migration
  ```bash
  pnpm run migrate:undo
  ```

- **Undo all migrations** - Rollback all migrations (⚠️ use with caution)
  ```bash
  pnpm run migrate:undo:all
  ```

- **Cleanup duplicates** - Remove duplicate migration entries (`.js` files when `.cjs` exists)
  ```bash
  pnpm run migrate:cleanup-duplicates
  ```

## Steps

1. Check migration status: `pnpm run migrate:status`
2. Cleanup duplicate migrations (if needed): `pnpm run migrate:cleanup-duplicates`
3. Run pending migrations: `pnpm run migrate`
4. Verify completion: `pnpm run migrate:status`

## Notes

- Migrations are idempotent (safe to run multiple times)
- Config file is automatically generated before each migration command (no need to run `migrate:generate-config` separately)
- Run commands from repository root directory
