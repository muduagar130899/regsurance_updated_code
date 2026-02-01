import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Get the directory of this file (env.ts) - compatible with both ESM and CommonJS
// In ESM contexts: uses import.meta.url (works in Node.js ESM, tsx, ts-node)
// In CommonJS contexts (bundled): falls back to finding common-library from process.cwd()
let __dirname: string;

// Check if import.meta.url is available (ESM context)
// Use a function to avoid esbuild processing this at build time in CommonJS mode
const getESMDir = (): string | null => {
    try {
        // Access import.meta.url - will be undefined/null in CommonJS bundled code
        const url = (typeof import.meta !== 'undefined' && (import.meta as any).url) ? (import.meta as any).url : null;
        if (url) {
            return path.dirname(fileURLToPath(url));
        }
    } catch (error) {
        console.error('import.meta not available: Error getting ESM directory:', error);
    }

    return null;
};

const esmDir = getESMDir();
if (esmDir) {
    __dirname = esmDir;
} else {
    // CommonJS fallback: Find common-library/config from process.cwd()
    // This works when code is bundled as CommonJS (like lambda builds)
    const findCommonLibraryConfig = (): string => {
        let current = process.cwd();
        const maxDepth = 10;
        
        for (let i = 0; i < maxDepth; i++) {
            const commonLibPath = path.resolve(current, 'common-library');
            if (fs.existsSync(commonLibPath)) {
                const configPath = path.resolve(commonLibPath, 'config');
                if (fs.existsSync(configPath)) {
                    return configPath;
                }
            }
            const parent = path.resolve(current, '..');
            if (parent === current) break;
            current = parent;
        }
        
        // Last resort: assume standard structure
        return path.resolve(process.cwd(), 'common-library/config');
    };
    
    __dirname = findCommonLibraryConfig();
}

// Singleton flag to ensure env loading happens only once
let envLoaded = false;

// Load .env files in priority order:
// 1. common-library/.env (HIGHEST PRIORITY - where database config lives)
// 2. Current working directory
// This is idempotent - will only load once even if module is imported multiple times
if (!envLoaded) {
  envLoaded = true;
  (() => {
    // Find repo root by traversing UP from this file's location.
    const findRepoRoot = (): string => {
        // Start from this file's directory: common-library/config and go up 2 levels to get repo root.
        const repoRoot = path.resolve(__dirname, '../..');
        
        // Verify it's the repo root by checking for common-library directory
        const commonLibraryPath = path.resolve(repoRoot, 'common-library');
        if (fs.existsSync(commonLibraryPath)) {
            return repoRoot;
        }
        
        // Fallback: try traversing up from process.cwd() if file-based resolution fails
        let current = process.cwd();
        const maxDepth = 5;

        for (let i = 0; i < maxDepth; i++) {
            const testPath = path.resolve(current, 'common-library');

            if (fs.existsSync(testPath)) {
                return current;
            }

            const parent = path.resolve(current, '..');

            if (parent === current) break; // Reached filesystem root

            current = parent;
        }
        
        // Last resort: return the calculated repo root anyway
        return repoRoot;
    };

    const repoRoot = findRepoRoot();
    const loaded: string[] = [];

    // Load common-library/.env first (highest priority)
    const commonLibraryEnv = path.resolve(repoRoot, 'common-library/.env');

    // Load other repo .env files (don't override, just add missing vars)
    const backendEnv = path.resolve(repoRoot, 'backend/.env');

    if (fs.existsSync(commonLibraryEnv)) {
        dotenv.config({ path: commonLibraryEnv, override: true });
        loaded.push(commonLibraryEnv);
    }

    if (fs.existsSync(backendEnv)) {
        dotenv.config({ path: backendEnv, override: false });
        loaded.push(backendEnv);
    }
    
    // Fallback to current working directory
    const cwdEnv = path.resolve(process.cwd(), '.env');

    if (fs.existsSync(cwdEnv) && !loaded.includes(cwdEnv)) {
        dotenv.config({ path: cwdEnv, override: false });
        loaded.push(cwdEnv);
    }

    if (process.env.DEBUG_COMMON_ENV === '1') {
        console.log('[common-library] dotenv loaded from:', loaded.length ? loaded : 'none');
        console.log('[common-library] repo root resolved to:', repoRoot);
        console.log('[common-library] PORT from env:', process.env.PORT || '<not set>');
        console.log('[common-library] CORS_ORIGIN from env:', process.env.CORS_ORIGIN || '<not set>');
    }
  })();
}

const {
    EMAIL_USER,
    EMAIL_PASSWORD,
    AWS_ACCESS_KEY_ID,
    AWS_SECRET_ACCESS_KEY,
    AWS_REGION,
    AWS_S3_BUCKET_NAME,
    BASE_URL,
    POSTGRE_DB_NAME,
    POSTGRE_DB_USER,
    POSTGRE_DB_PASSWORD,
    POSTGRE_DB_HOST,
    POSTGRE_DB_PORT,
    POSTGRE_DB_DIALECT,
    POSTGRE_DB_POOL_MAX,
    POSTGRE_DB_POOL_MIN,
    POSTGRE_DB_POOL_ACQUIRE,
    POSTGRE_DB_POOL_IDLE,
    POSTGRE_DB_LOGGING,
    MONGODB_URI,
    MONGO_DB_NAME,
    GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET,
    GOOGLE_CALLBACK_URL,
    NODE_ENV,
    SUPERADMIN_MODE
} = process.env;

const EMAIL = {
    USER: EMAIL_USER || '',
    PASSWORD: EMAIL_PASSWORD || '',
};

const AWS = {
    ACCESS_KEY_ID: AWS_ACCESS_KEY_ID || '',
    SECRET_ACCESS_KEY: AWS_SECRET_ACCESS_KEY || '',
    REGION: AWS_REGION || 'eu-west-1',
    S3_BUCKET_NAME: AWS_S3_BUCKET_NAME || '',
};

const POSTGRE = {
    NAME: POSTGRE_DB_NAME || '',
    USER: POSTGRE_DB_USER || '',
    PASSWORD: POSTGRE_DB_PASSWORD || '',
    HOST: POSTGRE_DB_HOST || '',
    PORT: POSTGRE_DB_PORT || '',
    DIALECT: POSTGRE_DB_DIALECT || 'postgres',
    POOL_MAX: POSTGRE_DB_POOL_MAX || '',
    POOL_MIN: POSTGRE_DB_POOL_MIN || '',
    POOL_ACQUIRE: POSTGRE_DB_POOL_ACQUIRE || '',
    POOL_IDLE: POSTGRE_DB_POOL_IDLE || '',
    LOGGING: POSTGRE_DB_LOGGING || '',
};

const MONGO = {
    URI: MONGODB_URI || '',
    NAME: MONGO_DB_NAME || '',
};

const GOOGLE = {
    CLIENT_ID: GOOGLE_CLIENT_ID || '',
    CLIENT_SECRET: GOOGLE_CLIENT_SECRET || '',
    CALLBACK_URL: GOOGLE_CALLBACK_URL || '',
};

const ENV = {
    NODE_ENV: NODE_ENV || '',
    BASE_URL: BASE_URL || '',
};

const FEATURE_FLAGS = {
    SUPERADMIN_MODE: SUPERADMIN_MODE === 'true' || SUPERADMIN_MODE === '1',
};

export const GLOBAL_ENV = {
    EMAIL,
    AWS,
    POSTGRE,
    MONGO,
    GOOGLE,
    ENV,
    FEATURE_FLAGS,
};
