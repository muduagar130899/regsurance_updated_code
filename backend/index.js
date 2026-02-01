import "./orm";

import dotenv from "dotenv";
dotenv.config();

import express from "express";
import session from "express-session";
import helmet from "helmet";
import morgan from "morgan";
import compression from "compression";
import bodyParser from "body-parser";
import cookieParser from "cookie-parser";
import passport from "passport";

// Database and session management
import connectPgSimple from "connect-pg-simple";
import { Pool } from "pg";

import { GLOBAL_ENV } from "common-library";
import { sequelize } from "./orm";
import { connectMongoDB, getPoolConfig } from "./config.js";

// Documentation
import swaggerUi from "swagger-ui-express";
import { createRequire } from "module";
import { fileURLToPath } from "url";
import { dirname, resolve } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Resolve swagger.json path - works from both source (backend/) and dist (backend/dist/)
// From source: ../common-library = workspace root/common-library
// From dist: ../../common-library = workspace root/common-library
const requireJson = createRequire(import.meta.url);
const isDist = __dirname.endsWith('/dist') || __dirname.endsWith('\\dist');
const swaggerPath = isDist 
  ? resolve(__dirname, "../../common-library/config/swagger.json")
  : resolve(__dirname, "../common-library/config/swagger.json");
const swaggerDocument = requireJson(swaggerPath);

// Custom middleware and routes
import { setupCORS } from "./middleware/cors.js";
import { setupRoutes } from "./routes/index.js";

// Passport configuration
import { configurePassport as passportConfig } from "./config.js";

// Application configuration and states.
// Parse and validate PORT (must be a number)
// Auto-detect and fix swapped PORT/HOST values
const parsePort = (portValue, hostValue, defaultValue = 3000) => {
  // Check if PORT looks like a hostname (contains letters or is "localhost")
  const portIsHostname = portValue && (isNaN(parseInt(portValue, 10)) || portValue.toLowerCase() === "localhost");
  // Check if HOST looks like a port number (is a valid number)
  const hostIsPort = hostValue && !isNaN(parseInt(hostValue, 10)) && parseInt(hostValue, 10) >= 1 && parseInt(hostValue, 10) <= 65535;
  
  // If they appear swapped, use HOST as PORT
  if (portIsHostname && hostIsPort) {
    console.warn(`⚠️  PORT and HOST appear to be swapped. Using HOST="${hostValue}" as PORT and PORT="${portValue}" as HOST`);
    return parseInt(hostValue, 10);
  }
  
  // Normal parsing
  if (!portValue) return defaultValue;
  const parsed = parseInt(portValue, 10);
  if (isNaN(parsed) || parsed < 1 || parsed > 65535) {
    console.warn(`⚠️  Invalid PORT value "${portValue}", using default ${defaultValue}`);
    return defaultValue;
  }
  return parsed;
};

// Validate HOST (must be a valid hostname/IP, not a number)
// Auto-detect and fix swapped PORT/HOST values
const parseHost = (hostValue, portValue, defaultValue = "localhost") => {
  // Check if PORT looks like a hostname (contains letters or is "localhost")
  const portIsHostname = portValue && (isNaN(parseInt(portValue, 10)) || portValue.toLowerCase() === "localhost");
  // Check if HOST looks like a port number (is a valid number)
  const hostIsPort = hostValue && !isNaN(parseInt(hostValue, 10)) && parseInt(hostValue, 10) >= 1 && parseInt(hostValue, 10) <= 65535;
  
  // If they appear swapped, use PORT as HOST
  if (portIsHostname && hostIsPort) {
    return portValue;
  }
  
  // Normal parsing
  if (!hostValue) return defaultValue;
  const numValue = parseInt(hostValue, 10);
  if (!isNaN(numValue)) {
    console.warn(`⚠️  HOST appears to be a number "${hostValue}", using default "${defaultValue}"`);
    return defaultValue;
  }
  return hostValue;
};

const config = {
  port: parsePort(process.env.PORT, process.env.HOST, 3000),
  host: parseHost(process.env.HOST, process.env.PORT, "localhost"),
  env: GLOBAL_ENV.ENV.NODE_ENV || "development",
};

const app = {
  startTime: new Date(),
  version: requireJson("./package.json").version,
  name: requireJson("./package.json").name,
};

// Database pool configuration
const poolConfig = getPoolConfig();

// Global server instance tracker to prevent multiple servers in watch mode
let currentServer = null;

/**
 * Create and configure Express application
 * Sets up all middleware in the correct order
 */
const createApp = () => {
  const expressApp = express();

  // 1. CORS (must be first)
  setupCORS(expressApp);

  // 2. Security middleware
  expressApp.use(
    helmet({
      contentSecurityPolicy: false, // Disabled for Swagger UI
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: { policy: "cross-origin" },
      crossOriginOpenerPolicy: false,
    })
  );

  // 3. Logging middleware
  if (config.env === "development") {
    expressApp.use(morgan("dev"));
  } else {
    expressApp.use(
      morgan("combined", {
        skip: (req, res) => res.statusCode < 400, // Only log errors in production
      })
    );
  }

  // 4. Documentation middleware
  expressApp.use("/api-docs", swaggerUi.serve);
  expressApp.get(
    "/api-docs",
    swaggerUi.setup(swaggerDocument, {
      explorer: true,
      customSiteTitle: "Regsurance API Documentation",
      swaggerOptions: {
        url: "/api-docs/swagger.json",
        displayRequestDuration: true,
        persistAuthorization: true,
        tryItOutEnabled: true,
        filter: true,
        withCredentials: false,
      },
    })
  );
  expressApp.get("/api-docs/swagger.json", (req, res) => {
    res.setHeader("Content-Type", "application/json");
    res.send(swaggerDocument);
  });

  // 5. Compression middleware
  expressApp.use(
    compression({
      filter: (req, res) => {
        if (req.headers["x-no-compression"]) {
          return false;
        }
        return compression.filter(req, res);
      },
      level: 6, // Default compression level
      threshold: 1024, // Only compress responses bigger than 1KB
    })
  );

  // 6. Static file serving
  expressApp.use(
    express.static("public", {
      maxAge: "1d",
      etag: true,
      lastModified: true,
    })
  );

  // 7. Body parsing middleware
  expressApp.use(bodyParser.json({ limit: "10mb" }));
  expressApp.use(bodyParser.urlencoded({ extended: true, limit: "10mb" }));
  expressApp.use(cookieParser());

  // 8. Session middleware
  const sessionPool = new Pool(poolConfig);
  const pgSession = connectPgSimple(session);
  expressApp.use(
    session({
      store: new pgSession({
        pool: sessionPool,
        tableName: "session",
        createTableIfMissing: true,
      }),
      secret: process.env.SESSION_SECRET || "keyboard cat",
      resave: false,
      saveUninitialized: false,
      cookie: {
        secure: config.env === "production",
        httpOnly: true,
        maxAge: 24 * 60 * 60 * 1000, // 24 hours
        sameSite: config.env === "production" ? "none" : "lax", // Allow cross-site cookies in production for OAuth
      },
    })
  );

  // 9. Authentication middleware
  expressApp.use(passport.initialize());
  expressApp.use(passport.session());

  return expressApp;
};

/**
 * Close existing server gracefully
 */
const closeExistingServer = () => {
  return new Promise((resolve) => {
    if (currentServer) {
      console.log("🔄 Closing existing server instance...");
      currentServer.close(() => {
        console.log("✅ Previous server instance closed");
        currentServer = null;
        // Small delay to ensure port is fully released
        setTimeout(resolve, 100);
      });
    } else {
      resolve();
    }
  });
};

/**
 * Start the Express server
 * Creates app, sets up routes, and starts listening
 * Handles graceful shutdown of previous instance in watch mode
 */
const startServer = async () => {
  // Close any existing server instance (for tsx watch mode)
  await closeExistingServer();
  
  const expressApp = createApp();
  setupRoutes(expressApp);
  
  const server = expressApp.listen(config.port, config.host, () => {
    console.log("🚀 Express server started successfully!");
    console.log(`📍 Server running at http://${config.host}:${config.port}/`);
    console.log(`🔧 Environment: ${config.env}`);
    console.log(`📦 Application: ${app.name} v${app.version}`);
    console.log(`⏰ Started at: ${app.startTime.toISOString()}`);
  });

  server.on("error", (error) => {
    if (error.code === "EADDRINUSE") {
      console.error(`❌ Error: Port ${config.port} is already in use`);
      console.error(
        "   Try using a different port or stop the process using this port"
      );
      console.error(`   Hint: Check if another instance is running or wait a moment for port release`);
    } else {
      console.error("❌ Server error:", error.message);
    }
    // Don't exit in watch mode - let tsx handle restart
    if (process.env.TSX_WATCH !== "true") {
      process.exit(1);
    }
  });

  // Track server instance
  currentServer = server;
  
  return server;
};

/**
 * Graceful shutdown handler with database cleanup
 */
const gracefulShutdownWithDb = (server, signal) => {
  console.log(`\n🔄 Received ${signal}. Starting graceful shutdown...`);
  sequelize
    .close()
    .catch((error) => {
      console.error("❌ Error disconnecting database:", error.message);
    })
    .finally(() => {
      server.close((err) => {
        if (err) {
          console.error("❌ Error during server shutdown:", err);
          process.exit(1);
        }
        console.log("✅ Express server closed successfully");
        console.log("👋 Goodbye!");
        process.exit(0);
      });
    });
  setTimeout(() => {
    console.error("⚠️  Forced shutdown after 10 seconds");
    process.exit(1);
  }, 10000);
};

/**
 * Main application entry point
 * Handles database connection, model syncing, and server startup
 */
const main = async () => {
  try {
    console.log(`🎯 Starting ${app.name} v${app.version} with Express.js...`);
    
    // Set up error handlers
    process.on("uncaughtException", (error) => {
      console.error("❌ Uncaught Exception:", error);
      process.exit(1);
    });
    process.on("unhandledRejection", (reason, promise) => {
      console.error("❌ Unhandled Rejection at:", promise, "reason:", reason);
      process.exit(1);
    });

    // Initialize MongoDB connection
    connectMongoDB().catch((err) =>
      console.error("❌ MongoDB connection error:", err)
    );

    // Initialize Passport
    passportConfig(passport);
    console.log("✅ Authentication middleware initialized");

    // Try to connect to PostgreSQL in the background so it doesn't block server startup
    // sequelize
    //   .authenticate()
    //   .then(() => {
    //     console.log("✅ PostgreSQL connection has been established successfully.");
    //   })
    //   .catch((dbError) => {
    //     console.error("❌ Unable to connect to PostgreSQL database:", dbError?.message || dbError);
    //     console.error("⚠️  Continuing to run the server without an active database connection.");
    //   });

    

    // try {
    //   await sequelize.authenticate();
    //   console.log("✅ PostgreSQL connection has been established successfully.");
    
    //   if (GLOBAL_ENV.ENV.NODE_ENV === "LOCAL") {
    //     // NOTE: This file is plain JavaScript (ESM). TypeScript-only assertions like:
    //     // `sequelize.models as Record<string, ModelStatic<Model>>` are invalid here.
    //     // We just read models off Sequelize at runtime.
    //     const {
    //       UserRole,
    //       User,
    //       Session,
    //       Upload,
    //       RecentSearch,
    //       LogUserActivity,
    //       LogDataActivity,
    //     } = sequelize.models;
    
    //     // 🔑 CREATE TABLES IN CORRECT ORDER
    //     await UserRole.sync({ force: true });
    //     await User.sync({ force: true });
    
    //     await Session.sync({ force: true });
    //     await Upload.sync({ force: true });
    //     await RecentSearch.sync({ force: true });
    //     await LogUserActivity.sync({ force: true });
    //     await LogDataActivity.sync({ force: true });
    
    //     console.log("✅ PostgreSQL tables created in correct dependency order");
    //   }
    // } catch (error) {
    //   console.error("❌ PostgreSQL initialization failed:", error);
    //   process.exit(1);
    // }
    
    try {
      await sequelize.authenticate();
      console.log("✅ PostgreSQL connection has been established successfully.");
    
      if (GLOBAL_ENV.ENV.NODE_ENV === "LOCAL") {
        await sequelize.sync(); // ✅ NO force
        console.log("✅ PostgreSQL tables synced safely");
      }
    } catch (error) {
      console.error("❌ PostgreSQL initialization failed:", error);
      process.exit(1);
    }
    


    
    
    


    
    // Start the server immediately (async to handle graceful shutdown of previous instance)
    const server = await startServer();

    // Set up graceful shutdown handlers
    process.on("SIGTERM", () => gracefulShutdownWithDb(server, "SIGTERM"));
    process.on("SIGINT", () => gracefulShutdownWithDb(server, "SIGINT"));

    // Windows-specific signal handling
    if (process.platform === "win32") {
      const readline = await import("readline");
      const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout,
      });
      rl.on("SIGINT", () => {
        process.emit("SIGINT");
      });
    }
  } catch (error) {
    console.error("❌ Failed to initialize application:", error.message);
    process.exit(1);
  }
};

// Start the application (always in dev/watch mode; tests can import main without calling it)
if (process.env.NODE_ENV !== "test") {
  main();
}

export { app, config, createApp, startServer, main, sequelize };
