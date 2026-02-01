import { sequelize } from "../orm";
import authRouter from "./auth.js";
import usersRouter from "./users.js";
import endUsersRouter from "./endUsers.js";
import dataHandlingRouter from "./dataHandling.js";
import uploadsRouter from "./uploads.js";
import documentsRouter from "./documents.js";
import analyticsRouter from "./analytics.js";
import logActivityRouter from "./logActivity.js";
import { GLOBAL_ENV } from "common-library";

/**
 * Setup all routes for the Express application
 * @param {Object} app - Express app instance
 */
export const setupRoutes = (app) => {
  app.use("/api/auth", authRouter);
  app.use("/api/users", usersRouter);
  app.use("/api/end-users", endUsersRouter);
  app.use("/api/analytics", analyticsRouter);

  app.use("/api/data", dataHandlingRouter);

  app.use("/api/data", uploadsRouter);
  app.use("/api/documents", documentsRouter);
  app.use("/api/file", uploadsRouter);

  app.use("/api/logs", logActivityRouter);

  app.use("/api/logs", logActivityRouter); // Activity logging (user and data activities)

  // Health check endpoint
  app.get("/api/health", async (req, res) => {
    try {
      const dbHealth = await sequelize.authenticate();
      const health = {
        status: dbHealth.status === "connected" ? "healthy" : "unhealthy",
        timestamp: new Date().toISOString(),
        uptime: Math.floor((Date.now() - app.startTime?.getTime()) / 1000),
        version: app.version,
        environment: GLOBAL_ENV.ENV.NODE_ENV,
        memory: process.memoryUsage(),
        pid: process.pid,
        database: dbHealth,
      };
      const statusCode = health.status === "healthy" ? 200 : 503;
      res.status(statusCode).json(health);
    } catch (error) {
      const health = {
        status: "unhealthy",
        timestamp: new Date().toISOString(),
        uptime: Math.floor((Date.now() - app.startTime?.getTime()) / 1000),
        version: app.version,
        environment: GLOBAL_ENV.ENV.NODE_ENV,
        memory: process.memoryUsage(),
        pid: process.pid,
        database: {
          status: "error",
          error: error.message,
        },
        error: "Health check failed",
      };
      res.status(503).json(health);
    }
  });

  // Status endpoint
  app.get("/api/status", (req, res) => {
    const status = {
      application: app.name,
      version: app.version,
      environment: GLOBAL_ENV.ENV.NODE_ENV,
      status: "running",
      timestamp: new Date().toISOString(),
      uptime: {
        seconds: Math.floor((Date.now() - app.startTime?.getTime()) / 1000),
        started: app.startTime?.toISOString(),
      },
      system: {
        platform: process.platform,
        nodeVersion: process.version,
        architecture: process.arch,
        memory: process.memoryUsage(),
        pid: process.pid,
        cpuUsage: process.cpuUsage(),
      },
      request: {
        ip: req.ip,
        userAgent: req.get("User-Agent"),
        method: req.method,
        url: req.originalUrl,
        headers: req.headers,
      },
    };
    res.json(status);
  });

  // 404 handler for API routes
  app.use("/api/*", (req, res) => {
    const error = {
      error: "Not Found",
      message: `The requested resource ${req.originalUrl} was not found`,
      status: 404,
      timestamp: new Date().toISOString(),
      method: req.method,
      url: req.originalUrl,
    };
    res.status(404).json(error);
  });

  // Global error handler
  app.use((err, req, res, next) => {
    console.error("❌ Error:", err.stack);
    const error = {
      error:
        GLOBAL_ENV.ENV.NODE_ENV === "production" ? "Internal Server Error" : err.message,
      status: err.status || 500,
      timestamp: new Date().toISOString(),
    };
    if (GLOBAL_ENV.ENV.NODE_ENV !== "production") {
      error.stack = err.stack;
    }
    res.status(error.status).json(error);
  });
};

export default setupRoutes;
