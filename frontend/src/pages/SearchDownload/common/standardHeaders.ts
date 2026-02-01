/**
 * Standard Headers Helper
 * 
 * Provides all standard header display names that should always be available
 * in the column selector, even if not present in uploaded data.
 * Uses common-library as single source of truth.
 */

import { getAllStandardHeaderDisplayNames as getStandardDisplayNames, CRITICAL_COLUMNS } from '@common-library';

/**
 * Get all standard header display names
 * These should always be available in column selector, even if not in uploaded data
 * Re-exported from common-library for single source of truth
 */
export const getAllStandardHeaderDisplayNames = (): string[] => {
  return getStandardDisplayNames();
};

/**
 * Get only columns that were actually uploaded (no missing headers added)
 * Maintains the exact chronological order from STANDARD_HEADER_FIELDS (backend definition)
 * 
 * @param availableColumns - Columns from uploaded data (standardizedHeaders from API, may be lowercase)
 * @returns Array with only uploaded columns in exact backend order (using display names from FIELD_DISPLAY_NAME_MAP)
 */
export const mergeStandardHeadersWithAvailable = (availableColumns: string[]): string[] => {
  const allStandardHeaders = getAllStandardHeaderDisplayNames();
  const result: string[] = [];
  const added = new Set<string>();
  
  // Normalize availableColumns to lowercase for case-insensitive comparison
  const normalizedAvailableColumns = availableColumns.map(col => col.toLowerCase().trim());
  
  // Only add headers that were actually uploaded (in chronological order)
  // This ensures the modal shows headers in the same order as defined in STANDARD_HEADER_FIELDS
  // Use case-insensitive comparison since API returns lowercase headers
  allStandardHeaders.forEach(header => {
    const normalizedHeader = header.toLowerCase().trim();
    if (normalizedAvailableColumns.includes(normalizedHeader)) {
      result.push(header); // Use display name (uppercase) from FIELD_DISPLAY_NAME_MAP
      added.add(normalizedHeader);
    }
  });
  
  // Then, add any non-standard columns from uploaded data that aren't already in the standard list
  availableColumns.forEach(col => {
    const normalizedCol = col.toLowerCase().trim();
    if (!added.has(normalizedCol)) {
      result.push(col);
      added.add(normalizedCol);
    }
  });
  
  return result;
};

/**
 * Get missing required fields (critical columns that were not uploaded)
 * @param availableColumns - Columns from uploaded data (may be lowercase from API)
 * @returns Array of missing required field display names (using display names from FIELD_DISPLAY_NAME_MAP)
 */
export const getMissingRequiredFields = (availableColumns: string[]): string[] => {
  // Get display names of critical columns
  const requiredFieldDisplayNames = CRITICAL_COLUMNS.map((col) => col.displayName);
  
  // Normalize availableColumns to lowercase for case-insensitive comparison
  const normalizedAvailableColumns = availableColumns.map(col => col.toLowerCase().trim());
  
  // Return only those that are NOT in availableColumns (case-insensitive comparison)
  return requiredFieldDisplayNames.filter((field) => {
    const normalizedField = field.toLowerCase().trim();
    return !normalizedAvailableColumns.includes(normalizedField);
  });
};

