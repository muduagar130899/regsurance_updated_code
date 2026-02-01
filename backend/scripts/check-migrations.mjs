// Script to check migration status in PostgreSQL
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';
import { register } from 'tsx/esm/api';
import dotenv from 'dotenv';
import { existsSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load .env files in priority order (same as generate-sequelize-config.mjs):
// 1. common-library/.env (where database config usually lives)
// 2. backend/.env (fallback)
const commonLibraryEnv = resolve(__dirname, '../../common-library/.env');
const backendEnv = resolve(__dirname, '../.env');
const cwdEnv = resolve(process.cwd(), '.env');

// Load common-library/.env (where database config is typically stored)
if (existsSync(commonLibraryEnv)) {
  dotenv.config({ path: commonLibraryEnv, override: true });
  console.log(`📝 Loaded common-library .env from: ${commonLibraryEnv}`);
} else {
  console.log(`ℹ️  common-library/.env not found at: ${commonLibraryEnv}`);
}

// Then load backend/.env (will only add variables not already set)
if (existsSync(backendEnv)) {
  dotenv.config({ path: backendEnv, override: false }); // Don't override, just add missing vars
  console.log(`📝 Loaded backend .env from: ${backendEnv}`);
}

// Finally try current working directory (don't override)
if (existsSync(cwdEnv) && cwdEnv !== backendEnv && cwdEnv !== commonLibraryEnv) {
  dotenv.config({ path: cwdEnv, override: false });
  console.log(`📝 Loaded .env from: ${cwdEnv}`);
}

// Register tsx to handle TypeScript imports
register({
  extensions: ['.ts', '.tsx'],
});

// Import sequelize connection
const { sequelize } = await import('../orm.ts');

async function checkMigrations() {
  try {
    await sequelize.authenticate();
    console.log('✅ Database connection established\n');

    // Check SequelizeMeta table (tracks completed migrations)
    const [results] = await sequelize.query(`
      SELECT * FROM "SequelizeMeta" 
      ORDER BY name;
    `);

    console.log('📋 Completed Migrations:');
    if (results.length === 0) {
      console.log('   No migrations have been run yet.\n');
    } else {
      results.forEach((row) => {
        console.log(`   ✅ ${row.name}`);
      });
      console.log(`\n   Total: ${results.length} migration(s)\n`);
    }

    // Check table existence
    const tables = await sequelize.getQueryInterface().showAllTables();
    console.log('📊 Database Tables:');
    tables.forEach((table) => {
      console.log(`   📦 ${table}`);
    });
    console.log(`\n   Total: ${tables.length} table(s)\n`);

  } catch (error) {
    if (error.message.includes('does not exist')) {
      console.log('ℹ️  SequelizeMeta table does not exist yet (no migrations run)');
    } else {
      console.error('❌ Error:', error.message);
    }
  } finally {
    await sequelize.close();
  }
}

checkMigrations();
