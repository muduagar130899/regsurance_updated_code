/**
 * Standard Headers Configuration
 * 
 * Single source of truth for all standard header field names and their display names.
 * Used by both backend (lambda) and frontend to ensure consistency.
 */

/**
 * Standard header field names (backend format)
 * These are the standardized field names used in the database and API
 */
export const STANDARD_HEADER_FIELDS: readonly string[] = [
  'product_sku',
  'product_name',
  'packaging_assembly_id',
  'component_name',
  'component_id',
  'components_count',
  'material_category',
  'material_subtype',
  'component_weight_g',
  'weight_unit',
  'total_component_weight_in_packaging_assembly',
  'packaging_level',
  'is_flexible_plastic',
  'component_colour',
  'pcr_content_pct',
  'recycled_content_cert_en15343',
  'contact_with_dg',
  'packaging_format',
  'svhc_presence',
  'svhc_concentration_pct',
  'recyclability_grade',
  'is_reusable',
  'food_contact_safe',
  'cosmetics_contact_safe',
  'pfas_concern',
  'material_country_of_origin',
  'un_certified',
  'composite_material_1_name',
  'composite_material_1_pct',
  'composite_material_2_name',
  'composite_material_2_pct',
  'composite_material_3_name',
  'composite_material_3_pct',
  'legacy_code',
  'data_reviewer',
  'notes',
  'data_flag',
  'recycled_content_type',
  'compostable',
  'reuse_system_participation',
  'refillable',
  'recyclability_assessment_method',
  'dimensions_length_mm',
  'dimensions_width_mm',
  'dimensions_height_mm',
  'restricted_metal_presence',
] as const;

/**
 * Mapping from field names to display names (frontend format)
 * These are the exact refined/display names that clients should use in their Excel headers
 * Updated to match actual client Excel file headers (case-insensitive matching)
 */
export const FIELD_DISPLAY_NAME_MAP: Readonly<Record<string, string>> = {
  'product_sku': 'Product SKU',
  'product_name': 'Product Name',
  'packaging_assembly_id': 'Packaging Assembly ID',
  'component_name': 'Component Name',
  'component_id': 'Component ID',
  'components_count': 'Components Count (per assembly)',
  'material_category': 'Material Category',
  'material_subtype': 'Material Subtype',
  'component_weight_g': 'Component Weight (g)',
  'weight_unit': 'Weight Unit',
  'total_component_weight_in_packaging_assembly': 'Total Component Weight in Packaging Assembly',
  'packaging_level': 'Packaging Level',
  'is_flexible_plastic': 'Flexible Plastic?',
  'component_colour': 'Component Colour',
  'pcr_content_pct': 'Post-Consumer Recycled Content (%)',
  'recycled_content_cert_en15343': 'Recycled Content Certification (EN 15343)',
  'contact_with_dg': 'Contact with Dangerous Goods?',
  'packaging_format': 'Packaging Format',
  'svhc_presence': 'SVHC Presence?',
  'svhc_concentration_pct': 'SVHC Concentration (% w/w)',
  'recyclability_grade': 'Recyclability Performance Grade',
  'is_reusable': 'Reusable Packaging?',
  'food_contact_safe': 'Food Contact Safe?',
  'cosmetics_contact_safe': 'Cosmetics Contact Safe?',
  'pfas_concern': 'PFAS Concern?',
  'material_country_of_origin': 'Material Country of Origin',
  'un_certified': 'UN Certification (Yes/No)',
  'composite_material_1_name': 'Composite Material 1 (Primary)',
  'composite_material_1_pct': 'Composite Material 1 (%)',
  'composite_material_2_name': 'Composite Material 2',
  'composite_material_2_pct': 'Composite Material 2 (%)',
  'composite_material_3_name': 'Composite Material 3',
  'composite_material_3_pct': 'Composite Material 3 (%)',
  'legacy_code': 'Legacy Reference Code',
  'data_reviewer': 'Data Reviewer',
  'notes': 'Notes',
  'data_flag': 'Data Flag',
  'recycled_content_type': 'Recycled Content Type',
  'compostable': 'Compostable?',
  'reuse_system_participation': 'Reuse System Participation?',
  'refillable': 'Refillable?',
  'recyclability_assessment_method': 'Recyclability Assessment Method',
  'dimensions_length_mm': 'Dimensions-length mm',
  'dimensions_width_mm': 'Dimensions-width- mm',
  'dimensions_height_mm': 'Dimensions-height- mm',
  'restricted_metal_presence': 'Restricted metal presence',
} as const;

/**
 * Get all standard header field names (backend format)
 * @returns Array of standardized field names
 */
export const getStandardizedHeaders = (): string[] => {
  return [...STANDARD_HEADER_FIELDS];
};

/**
 * Get display name for a standardized field name
 * @param fieldName - The standardized field name (e.g., 'product_sku')
 * @returns The display name (e.g., 'Product SKU') or the field name if not found
 */
export const getDisplayNameForField = (fieldName: string): string => {
  return FIELD_DISPLAY_NAME_MAP[fieldName] || fieldName;
};

/**
 * Get all standard header display names (frontend format)
 * @returns Array of display names in the same order as STANDARD_HEADER_FIELDS
 */
export const getAllStandardHeaderDisplayNames = (): string[] => {
  return STANDARD_HEADER_FIELDS.map(field => getDisplayNameForField(field));
};

/**
 * Reverse mapping from refined/display names (as uploaded by clients) to backend field names
 * This is used to match client-uploaded headers (refined names) to our internal standardized field names
 * 
 * IMPORTANT: All keys are lowercase for case-insensitive matching.
 * This ensures consistent matching across the entire application regardless of how headers are formatted.
 * 
 * Matching is case-insensitive and trimmed - all comparisons throughout the app use lowercase.
 */
export const REFINED_NAME_TO_FIELD_MAP: Readonly<Record<string, string>> = {
  // Create reverse mapping from display names to field names
  // Use lowercase display name as key for case-insensitive matching
  ...Object.entries(FIELD_DISPLAY_NAME_MAP).reduce((acc, [fieldName, displayName]) => {
    acc[displayName.toLowerCase().trim()] = fieldName;
    return acc;
  }, {} as Record<string, string>)
} as const;

/**
 * Get backend field name from refined/display name (case-insensitive)
 * 
 * IMPORTANT: This function normalizes input to lowercase for matching.
 * All header comparisons throughout the application use lowercase for consistency.
 * 
 * @param refinedName - The refined/display name (e.g., 'Product SKU' or 'product sku')
 * @returns The backend field name (e.g., 'product_sku') or undefined if not found
 */
export const getFieldNameFromRefinedName = (refinedName: string): string | undefined => {
  // Normalize to lowercase for case-insensitive matching (consistent across entire app)
  const normalizedRefinedName = refinedName.toLowerCase().trim();
  return REFINED_NAME_TO_FIELD_MAP[normalizedRefinedName];
};

/**
 * Default columns that should be pre-selected in the frontend column selector modal
 * These are the critical/required fields that users typically want to see by default
 */
export const FRONTEND_DEFAULT_SELECTED_COLUMNS_IN_MODAL: readonly string[] = [
  'Product SKU',
  'Product Name',
  'Packaging Assembly ID',
  'Packaging Level',
  'Component Name'
] as const;
