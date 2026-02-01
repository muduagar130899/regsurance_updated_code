// Generate Sequelize CLI config from common-library
// This script imports the TypeScript config and outputs CommonJS format
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';
import { register } from 'tsx/esm/api';
import dotenv from 'dotenv';
import { existsSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load .env files in priority order:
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

// Import from common-library using tsx
const envModule = await import('../../common-library/config/env.ts');

const { GLOBAL_ENV } = envModule;

const parsePort = (value, fallback) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

const buildConfig = (env) => {
  const postgres = GLOBAL_ENV.POSTGRE;
  
  // Always log values being used (mask password) for debugging
  console.log(`\n📋 Building ${env} config:`);
  console.log(`  Database: ${postgres.NAME || '(empty)'}`);
  console.log(`  Host: ${postgres.HOST || '(empty)'}`);
  console.log(`  Port: ${postgres.PORT || '(empty)'} -> ${parsePort(postgres.PORT, 5432)}`);
  console.log(`  User: ${postgres.USER || '(empty)'}`);
  console.log(`  Password: ${postgres.PASSWORD ? '***' : '(empty)'}`);
  
  // Warn if critical values are missing
  if (!postgres.NAME || !postgres.HOST || !postgres.USER) {
    console.warn(`⚠️  WARNING: Missing critical database configuration values!`);
    console.warn(`   Make sure POSTGRE_DB_NAME, POSTGRE_DB_HOST, and POSTGRE_DB_USER are set in your .env file`);
  }
  
  const baseConfig = {
    username: postgres.USER,
    password: postgres.PASSWORD,
    database: postgres.NAME,
    host: postgres.HOST,
    port: parsePort(postgres.PORT, 5432),
    dialect: postgres.DIALECT,
  };

  const availableEnvironments = ['LOCAL', 'DEVELOPMENT', 'STAGING', 'PRODUCTION'];

  if(!availableEnvironments.includes(env)) {
    console.error(`⚠️  Invalid environment: ${env}. Available environments: ${availableEnvironments.join(', ')}`);
    process.exit(1);
  }

  return {
    ...baseConfig,
    dialectOptions: {
      ssl: {
        rejectUnauthorized: false, // Allow self-signed certificates
        mode: 'disable', // Disable SSL verification
      },
      connectTimeout: 15000,
      timezone: 'UTC',
    },
    pool: {
      max: 10,
      min: 0,
      acquire: 60000,
      idle: 10000,
    },
    logging: false,
    define: {
      timestamps: true,
      timezone: '+00:00',
    },
  };
};

// Get current NODE_ENV from environment
const currentNodeEnv = GLOBAL_ENV.ENV.NODE_ENV || process.env.NODE_ENV || 'UNAVAILABLE';

// Map NODE_ENV to Sequelize CLI config key
const getConfigKey = (env) => {
  const envUpper = env.toUpperCase();

  if (envUpper === 'UNAVAILABLE') {
    console.error(`⚠️  NODE_ENV is not set in the environment. Please set it in your .env file.`);
    process.exit(1);
  }

  return envUpper;
};

const configKey = getConfigKey(currentNodeEnv);
const configEnv = currentNodeEnv.toUpperCase();

console.log(`\n🔧 Current NODE_ENV: ${currentNodeEnv}`);
console.log(`📦 Generating config for: ${configKey}`);

// Build config only for current environment
const sequelizeConfig = {
  [configKey]: buildConfig(configEnv),
};

// Write to database.cjs
const fs = await import('fs');
const configString = `// Auto-generated from common-library/config/generate-sequelize-config.mjs
// Do not edit manually - run: pnpm run migrate:generate-config from root folder
// Generated for NODE_ENV: ${currentNodeEnv}

module.exports = ${JSON.stringify(sequelizeConfig, null, 2)};
`;

fs.writeFileSync(
  resolve(__dirname, 'database.cjs'),
  configString
);

console.log(`✅ Generated database.cjs for ${configKey} environment`);
