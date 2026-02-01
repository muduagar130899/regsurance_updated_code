/**
 * Request validation middleware
 */

import rateLimit from 'express-rate-limit';
import slowDown from 'express-slow-down';

// Rate limiting configuration
const createRateLimiter = (windowMs, max, message) => {
    return rateLimit({
        windowMs,
        max,
        message: { success: false, error: message },
        standardHeaders: true,
        legacyHeaders: false
    });
};

// Speed limiter configuration
const createSpeedLimiter = (windowMs, delayAfter, delayMs) => {
    return slowDown({
        windowMs,
        delayAfter,
        delayMs: (hits) => delayMs * (hits - delayAfter)
    });
};

// Different rate limiters for different routes
const limiters = {
    // Strict limits for authentication routes
    auth: createRateLimiter(
        15 * 60 * 1000, // 15 minutes
        500, // 500 requests
        'Too many login attempts. Please try again later.'
    ),

    // General API rate limiting
    api: createRateLimiter(
        15 * 60 * 1000, // 1 minute
        500, // 500 requests
        'Too many requests. Please try again later.'
    ),

    // Speed limiter for all routes
    speedLimiter: createSpeedLimiter(
        15 * 60 * 1000, // 1 minute
        1000, // Start slowing down after 1000 requests
        500 // Add 500ms delay per request
    )
};

export default limiters;
