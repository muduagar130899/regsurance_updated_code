/**
 * Validation middleware functions
 */

import createError from 'http-errors';

export const validatePagination = (req, res, next) => {
  try {
    const page = parseInt(req.query.page);
    const limit = parseInt(req.query.limit);
    if (page && (isNaN(page) || page < 1))
      throw createError(400, 'Invalid page number');
    if (limit && (isNaN(limit) || limit < 1 || limit > 100))
      throw createError(400, 'Invalid limit value. Must be between 1 and 100');
    req.pagination = {
      page: page || 1,
      limit: limit || 10
    };
    next();
  } catch (error) {
    next(error);
  }
};

export const validateSearch = (req, res, next) => {
  try {
    const { role, isActive, search } = req.query;
    const filter = {};
    if (role && !['admin', 'user', 'manager'].includes(role))
      throw createError(400, 'Invalid role value');
    if (isActive !== undefined && !['true', 'false'].includes(isActive))
      throw createError(400, 'Invalid isActive value');
    if (role) filter.role = role;
    if (isActive !== undefined) filter.isActive = isActive === 'true';
    if (search) {
      if (typeof search !== 'string' || search.length < 2)
        throw createError(400, 'Search term must be at least 2 characters long');
      filter.$or = [
        { username: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { "profile.firstName": { $regex: search, $options: "i" } },
        { "profile.lastName": { $regex: search, $options: "i" } },
      ];
    }
    req.filter = filter;
    next();
  } catch (error) {
    next(error);
  }
};

export const responseTime = (req, res, next) => {
  const start = process.hrtime();
  res.on('finish', () => {
    const [seconds, nanoseconds] = process.hrtime(start);
    const ms = (seconds * 1000) + (nanoseconds / 1000000);
    console.log(`${req.method} ${req.originalUrl} completed in ${ms.toFixed(2)}ms`);
  });
  next();
};

export const cacheControl = (duration) => (req, res, next) => {
  if (req.method === 'GET') {
    res.set('Cache-Control', `public, max-age=${duration}`);
  } else {
    res.set('Cache-Control', 'no-store');
  }
  next();
};
