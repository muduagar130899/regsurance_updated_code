/**
 * Timestamp utilities for consistent GMT/UTC handling
 */

/**
 * Get current timestamp in GMT/UTC format
 * @returns {Date} Current date in UTC
 */
export const getCurrentGMT = () => {
  return new Date();
};

/**
 * Format timestamp to GMT string
 * @param {Date} date - Date to format
 * @returns {string} Formatted GMT string
 */
export const formatToGMT = (date) => {
  return date.toISOString(); // Returns in format: 2023-10-19T12:30:45.123Z
};

/**
 * Parse GMT string to Date object
 * @param {string} gmtString - GMT string in ISO format
 * @returns {Date} Parsed date object
 */
export const parseFromGMT = (gmtString) => {
  return new Date(gmtString);
};

/**
 * Get GMT timestamp for database storage
 * @returns {string} Current timestamp in GMT format for database
 */
export const getGMTForDB = () => {
  return new Date().toISOString();
};

/**
 * Convert any date to GMT format
 * @param {Date|string} date - Date to convert
 * @returns {string} GMT formatted string
 */
export const toGMT = (date) => {
  const dateObj = date instanceof Date ? date : new Date(date);
  return dateObj.toISOString();
};

export default {
  getCurrentGMT,
  formatToGMT,
  parseFromGMT,
  getGMTForDB,
  toGMT,
};
