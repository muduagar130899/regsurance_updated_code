/**
 * Header mapping from refined headers (display names) to standardized backend field names
 * Clients now upload Excel files with refined/display names directly (e.g., "Product SKU")
 * We match these against our standard refined names and map to backend field names
 */
import { getFieldNameFromRefinedName, getDisplayNameForField, FIELD_DISPLAY_NAME_MAP } from '@common-library';

export interface HeaderMapping {
  [key: string]: string; // backend field name -> refined name (for backward compatibility, not used in new flow)
}

export interface StructuredHeaderMapping {
  [key: string]: {
    original: string; // The refined name as uploaded (e.g., "Product SKU")
    refined: string;   // Same as original (refined name)
  };
}

/**
 * Helper function to check if a header is blank (empty, null, or only whitespace/special characters)
 */
const isBlankHeader = (header: string | null | undefined): boolean => {
  if (!header) return true;
  const trimmed = String(header).trim();
  if (trimmed === '') return true;
  // Check if it only contains special characters (no alphanumeric characters)
  if (!/[a-zA-Z0-9]/.test(trimmed)) return true;
  return false;
};

/**
 * Create header mapping from refined names (legacy function, kept for compatibility)
 * @deprecated Not used in new flow where clients upload with refined names
 */
export const createHeaderMapping = (sourceHeaders: string[]): HeaderMapping => {
  const mapping: HeaderMapping = {};
  // This function is no longer used but kept for backward compatibility
  return mapping;
};

/**
 * Create structured header mapping from refined names (display names)
 * Only includes columns that were actually uploaded (skips blank headers)
 * 
 * IMPORTANT: All headers are expected to be lowercase (from parseExcelFile).
 * All matching is done in lowercase for case-insensitive comparison.
 */
export const createStructuredHeaderMapping = (sourceHeaders: string[]): StructuredHeaderMapping => {
  const mapping: StructuredHeaderMapping = {};
  
  // Log all available display names for debugging (normalized to lowercase)
  const allDisplayNames = Object.values(FIELD_DISPLAY_NAME_MAP);
  const allDisplayNamesLowercase = allDisplayNames.map(name => name.toLowerCase());
  console.log(`Available display names (${allDisplayNames.length} total):`, allDisplayNames.slice(0, 10).join(', '), '...');
  
  // Process each header from the uploaded Excel file
  // Headers are already lowercase from parseExcelFile, but we normalize again for safety
  sourceHeaders.forEach((header, index) => {
    // Skip blank headers (empty, null, or only whitespace/special characters)
    if (isBlankHeader(header)) {
      console.log(`Skipping blank header at index ${index}: "${header}"`);
      return;
    }
    
    // Normalize header to lowercase (headers from parseExcelFile are already lowercase, but normalize for safety)
    const trimmedHeader = String(header).trim();
    const normalizedHeader = trimmedHeader.toLowerCase();
    
    // Try to find matching backend field name from refined name (matching is case-insensitive via lowercase)
    // getFieldNameFromRefinedName normalizes to lowercase internally, so this works correctly
    const backendFieldName = getFieldNameFromRefinedName(normalizedHeader);
    
    if (backendFieldName) {
      // Found a match - map to backend field name
      // Store lowercase version for consistency (all headers stored in lowercase)
      mapping[backendFieldName] = {
        original: normalizedHeader, // The refined name as uploaded (stored in lowercase)
        refined: normalizedHeader   // Same as original (stored in lowercase)
      };
      console.log(`✅ Matched header "${trimmedHeader}" to backend field "${backendFieldName}"`);
    } else {
      // No match found - skip this column (as per requirements)
      console.log(`❌ Skipping unmatched header: "${trimmedHeader}" (not in standard headers)`);
      console.log(`   Normalized: "${normalizedHeader}"`);
      // Show closest matches for debugging (all comparisons in lowercase)
      const closestMatches = allDisplayNamesLowercase
        .filter(name => name.includes(normalizedHeader) || normalizedHeader.includes(name))
        .slice(0, 3)
        .map(lowerName => allDisplayNames.find(orig => orig.toLowerCase() === lowerName) || lowerName);
      if (closestMatches.length > 0) {
        console.log(`   Closest matches: ${closestMatches.join(', ')}`);
      }
    }
  });

  // DO NOT add all standard headers - only include what was uploaded
  const matchedCount = Object.keys(mapping).length;
  console.log(`📊 Created mapping for ${matchedCount} headers (out of ${sourceHeaders.length} uploaded)`);
  
  if (matchedCount === 0) {
    console.error('⚠️  WARNING: No headers matched! Data will not be processed.');
    console.error('   This usually means the Excel headers do not match the display names in FIELD_DISPLAY_NAME_MAP.');
    console.error('   Please verify that your Excel headers exactly match (case-insensitive) the display names.');
  }
  
  return mapping;
};

/**
 * Replace header values with refined names (display names)
 * Only includes headers that were actually uploaded (no missing headers added)
 * Converts headers to lowercase for storage (frontend will match and display beautified names)
 * @param headers - Headers from uploaded Excel file (should be refined names)
 * @param headerMapping - Not used anymore, kept for backward compatibility
 */
/**
 * Replace header values with refined names (display names)
 * Only includes headers that were actually uploaded (no missing headers added)
 * 
 * IMPORTANT: All headers are expected to be lowercase and are returned in lowercase.
 * This ensures consistent lowercase storage across the application.
 */
export const replaceHeaderValues = (headers: string[], headerMapping?: HeaderMapping): string[] => {
  // Filter out blank headers and get only refined names that were matched
  const result: string[] = [];
  
  headers.forEach(header => {
    // Skip blank headers
    if (isBlankHeader(header)) {
      return;
    }
    
    // Normalize to lowercase (headers from parseExcelFile are already lowercase, but normalize for safety)
    const trimmedHeader = String(header).trim();
    const normalizedHeader = trimmedHeader.toLowerCase();
    
    // Match using lowercase (getFieldNameFromRefinedName normalizes internally)
    const backendFieldName = getFieldNameFromRefinedName(normalizedHeader);
    
    if (backendFieldName) {
      // Return lowercase header for consistent storage
      result.push(normalizedHeader);
    }
  });
  
  return result;
};

// Re-export for backward compatibility
export { getDisplayNameForField };
