import cors from "cors";
import { GLOBAL_ENV } from "common-library";

// Parse allowed origins from environment variable
// Handle undefined CORS_ORIGIN gracefully
const envAllowedOrigins = (process.env.CORS_ORIGIN || "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

const isProduction = GLOBAL_ENV.ENV.NODE_ENV === "production";

// CORS configuration
const corsOptions = {
  origin: isProduction
    ? (origin, callback) => {
        if (!origin || envAllowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error("Not allowed by CORS"));
      }
    : true, // reflect request origin in non-production for smoother local dev
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH", "HEAD"],
  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "X-Requested-With",
    "Origin",
    "Accept",
    "api_key",
    "x-access-layer",
    "x-triggered",
  ],
  exposedHeaders: ["Content-Range", "X-Content-Range"],
  maxAge: 600,
  preflightContinue: false,
  optionsSuccessStatus: 204,
};

// Log CORS configuration at startup for visibility
console.log("CORS configuration:", {
  mode: isProduction ? "production" : "development",
  NODE_ENV: GLOBAL_ENV.ENV.NODE_ENV,
  CORS_ORIGINS: process.env.CORS_ORIGIN || "<not set>",
  resolvedAllowedOrigins: envAllowedOrigins,
});

/**
 * CORS middleware function
 * @param {Object} app - Express app instance
 */
export const setupCORS = (app) => {
  // IMPORTANT: CORS must be the first middleware in the chain
  // so that both preflight and actual responses always include CORS headers
  app.use(cors(corsOptions));
  
  // Ensure preflight requests are handled for all routes
  app.options("*", cors(corsOptions));
};

export const getCORSOptions = () => corsOptions;
export const getAllowedOrigins = () => envAllowedOrigins;
export default setupCORS;
