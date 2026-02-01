/**
 * Error handling middleware
 */

import createError from 'http-errors';
import { GLOBAL_ENV } from "common-library";

export const errorHandler = (err, req, res, next) => {
  console.error(err);
  let status = err.status || 500;
  let message = err.message || 'Internal Server Error';
  if (err.name === 'ValidationError') {
    status = 400;
    message = Object.values(err.errors).map(error => error.message).join(', ');
  } else if (err.name === 'CastError') {
    status = 400;
    message = 'Invalid ID format';
  } else if (err.code === 11000) {
    status = 409;
    message = 'Duplicate key error';
  }
  res.status(status).json({
    success: false,
    error: {
      status,
      message,
      ...(GLOBAL_ENV.ENV.NODE_ENV === 'development' && { stack: err.stack })
    }
  });
};

export const notFoundHandler = (req, res, next) => {
  next(createError(404, 'Resource not found'));
};
