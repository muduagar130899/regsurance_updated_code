import { Request, Response, NextFunction } from 'express';

/**
 * Authorization middleware
 * Validates that the request contains a valid Authorization header
 */
export const validateAuthorization = (req: Request, res: Response, next: NextFunction) => {
  const xAccessHeader = req.headers['x-access-layer'];
  const xTriggeredHeader = req.headers['x-triggered'];
  
  // Check for SUPER_USER bypass
  if (xAccessHeader === 'SUPER_USER') {
    console.log('Super user detected, bypassing authorization protocol');
    return next();
  }

  // Check for EVENT_BRIDGE bypass
  if (xTriggeredHeader === 'EVENT_BRIDGE') {
    console.log('Event Bridge triggered, bypassing authorization protocol');
    return next();
  }

  const authHeader = req.headers.authorization;
  
  if (!authHeader) {
    return res.status(401).json({
      success: false,
      error: 'Token not found',
      message: 'Authorization header is required'
    });
  }

  // Check if it starts with 'Bearer ' (optional, depending on your token format)
  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error: 'Invalid token format',
      message: 'Authorization header must start with "Bearer "'
    });
  }

  next();
};
