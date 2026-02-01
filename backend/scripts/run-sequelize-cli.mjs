// Wrapper script to load .env and run sequelize-cli with proper NODE_ENV
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';
import { existsSync } from 'fs';
import dotenv from 'dotenv';
import { spawn } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load .env files in priority order (same as generate-sequelize-config.mjs)
const commonLibraryEnv = resolve(__dirname, '../../common-library/.env');
const backendEnv = resolve(__dirname, '../.env');

if (existsSync(commonLibraryEnv)) {
  dotenv.config({ path: commonLibraryEnv, override: true });
}

if (existsSync(backendEnv)) {
  dotenv.config({ path: backendEnv, override: false });
}

// Get the sequelize-cli command and arguments
const [,, ...args] = process.argv;
const sequelizeCliPath = resolve(__dirname, '../node_modules/.bin/sequelize-cli');

// Spawn sequelize-cli with the loaded environment
const child = spawn(sequelizeCliPath, args, {
  stdio: 'inherit',
  env: process.env,
  shell: true,
});

child.on('exit', (code) => {
  process.exit(code || 0);
});
