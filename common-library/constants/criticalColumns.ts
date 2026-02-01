/**
 * Critical Columns Definition
 * 
 * These are the critical columns required for EPR and PPT reporting.
 * Used for data completeness calculations and analytics.
 */

import { FIELD_DISPLAY_NAME_MAP } from './standardHeaders';

export interface CriticalColumn {
  fieldName: string;
  displayName: string;
}

// Critical field names that are required for EPR and PPT reporting
const CRITICAL_FIELD_NAMES: readonly string[] = [
  'product_sku',
  'component_name',
  'components_count',
  'material_category',
  'material_subtype',
  'component_weight_g',
  'weight_unit',
  'packaging_level',
  'is_flexible_plastic',
  'component_colour',
  'pcr_content_pct',
  'recycled_content_cert_en15343',
  'recyclability_grade',
  'is_reusable',
  'reuse_system_participation'
] as const;

export const CRITICAL_COLUMNS: CriticalColumn[] = CRITICAL_FIELD_NAMES.map(fieldName => ({
  fieldName,
  displayName: FIELD_DISPLAY_NAME_MAP[fieldName] || fieldName
}));

// Get critical column field names as an array
export const getCriticalColumnFieldNames = (): string[] => {
  return CRITICAL_COLUMNS.map(col => col.fieldName);
};

/**
 * Check if a field name is a critical column
 * 
 * @param fieldName - The field name to check. Can be either:
 *   - Display name from error messages (e.g., "Number of Packaging Components")
 *   - Backend field name (e.g., "components_count")
 * @returns `true` if the field is a critical column, `false` otherwise
 * 
 * @example
 * ```typescript
 * isCriticalColumn("Number of Packaging Components") // returns true
 * isCriticalColumn("components_count") // returns true
 * isCriticalColumn("random_field") // returns false
 * ```
 */
export const isCriticalColumn = (fieldName: string): boolean => {
  const normalizedFieldName = fieldName.toLowerCase().trim();
  return CRITICAL_COLUMNS.some(col => 
    col.displayName.toLowerCase().trim() === normalizedFieldName ||
    col.fieldName.toLowerCase().trim() === normalizedFieldName
  );
};

/**
 * Get critical column by field name
 * 
 * @param fieldName - The field name to search for. Can be either:
 *   - Display name from error messages (e.g., "Number of Packaging Components")
 *   - Backend field name (e.g., "components_count")
 * @returns The critical column object if found, `undefined` otherwise
 * 
 * @example
 * ```typescript
 * getCriticalColumn("Number of Packaging Components") // returns CriticalColumn object
 * getCriticalColumn("components_count") // returns CriticalColumn object
 * getCriticalColumn("random_field") // returns undefined
 * ```
 */
export const getCriticalColumn = (fieldName: string): CriticalColumn | undefined => {
  const normalizedFieldName = fieldName.toLowerCase().trim();
  return CRITICAL_COLUMNS.find(col => 
    col.fieldName.toLowerCase().trim() === normalizedFieldName ||
    col.displayName.toLowerCase().trim() === normalizedFieldName
  );
};

// Additional fields used for analytics (not critical but important)
export const ANALYTICS_FIELDS = {
  PRODUCT_SKU: 'product_sku',
  PACKAGING_ASSEMBLY_ID: 'packaging_assembly_id',
  RECYCLABILITY_GRADE: 'recyclability_grade',
  IS_REUSABLE: 'is_reusable',
  FOOD_CONTACT_SAFE: 'food_contact_safe',
  COSMETICS_CONTACT_SAFE: 'cosmetics_contact_safe',
  SVHC_PRESENCE: 'svhc_presence',
  PFAS_CONCERN: 'pfas_concern',
  UN_CERTIFIED: 'un_certified',
  RESTRICTED_METAL_PRESENCE: 'restricted_metal_presence',
  IS_REFILLABLE: 'is_refillable',
  REUSE_SYSTEM_PARTICIPATION: 'reuse_system_participation',
} as const;
