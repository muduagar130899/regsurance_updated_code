import { SPECIAL_EMPTY_VALUES, EMPTY_VALUE_CONFIG } from 'helpers';

/**
 * Processes and normalizes weight unit values
 *
 * @description
 * Processes the weight unit field by:
 * 1. Validating the raw input value
 * 2. Checking for empty or special empty values (returns "-" if found)
 * 3. Normalizing valid weight unit variants to 'g' (grams)
 * 4. Returning "-" (default empty value) for invalid weight units
 *
 * Processing Logic:
 * - Empty values (undefined, null, "", "-", "n/a", etc.) → Returns "-" with error
 * - Valid weight units → Normalizes to 'g' (grams)
 * - Invalid weight units → Returns "-" with error
 *
 * Valid Weight Unit Variants:
 * - 'g', 'gram', 'grams' → Normalized to 'g'
 * - 'kg', 'kgs', 'kilogram', 'kilograms' → Normalized to 'g' (all weights stored in grams)
 *
 * @param {any} rawValue - The raw input value for weight unit
 *   - Can be: string, number, null, undefined, or special empty values
 *   - Examples:
 *     - Valid: "g", "gram", "grams", "kg", "kgs", "kilogram", "kilograms"
 *     - Invalid: "-", "", null, undefined, "n/a", "lb", "oz", "invalid"
 *
 * @param {string} [fieldName='Weight Unit'] - Display name for the field (default: 'Weight Unit')
 *
 * @returns {object} An object containing the processed value, errors, warnings, and info messages.
 * @returns {string} returns.value - The processed weight unit value
 *   - Returns "g" for valid weight units (normalized)
 *   - Returns "-" (EMPTY_VALUE_CONFIG.DEFAULT_VALUE) for empty/invalid values
 * @returns {string[]} returns.errors - An array of error messages
 *   - Empty value errors
 *   - Invalid weight unit errors
 * @returns {string[]} returns.warnings - An array of warning messages (not used in this function)
 * @returns {string[]} returns.info - An array of informational messages
 *   - Normalization messages when weight unit is converted to 'g'
 *
 * @example
 * // Example 1: Valid weight unit - grams
 * const result = processWeightUnit("g", "Weight Unit");
 * // Returns: { value: "g", errors: [], warnings: [], info: [] }
 *
 * @example
 * // Example 2: Valid weight unit - kilograms (normalized to grams)
 * const result = processWeightUnit("kg", "Weight Unit");
 * // Returns: { value: "g", errors: [], warnings: [], info: ["Weight Unit normalized: 'kg' -> 'g'"] }
 *
 * @example
 * // Example 3: Valid weight unit variant - "grams"
 * const result = processWeightUnit("grams", "Weight Unit");
 * // Returns: { value: "g", errors: [], warnings: [], info: ["Weight Unit normalized: 'grams' -> 'g'"] }
 *
 * @example
 * // Example 4: Empty value
 * const result = processWeightUnit("", "Weight Unit");
 * // Returns: { value: "-", errors: ["Weight Unit is empty after trimming, defaulting to -> '-'"], warnings: [], info: [] }
 *
 * @example
 * // Example 5: Special empty value
 * const result = processWeightUnit("-", "Weight Unit");
 * // Returns: { value: "-", errors: ["Weight Unit treated as empty for special value: '-'"], warnings: [], info: [] }
 *
 * @example
 * // Example 6: Invalid weight unit
 * const result = processWeightUnit("lb", "Weight Unit");
 * // Returns: { value: "-", errors: ["Weight Unit contains invalid value: 'lb'"], warnings: [], info: [] }
 *
 * @example
 * // Example 7: Null value
 * const result = processWeightUnit(null, "Weight Unit");
 * // Returns: { value: "-", errors: ["Weight Unit is empty, defaulting to -> '-'"], warnings: [], info: [] }
 */
export const processWeightUnit = (rawValue: any, fieldName: string = 'Weight Unit'): { value: string; errors: string[]; warnings: string[]; info: string[] } => {
  const errors: string[] = [];
  const warnings: string[] = [];
  const info: string[] = [];

  if (rawValue === undefined || rawValue === null || rawValue === '') {
    errors.push(EMPTY_VALUE_CONFIG.MESSAGES.EMPTY(fieldName));
    return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
  }

  const stringValue = String(rawValue).trim();
  if (stringValue === '') {
    errors.push(EMPTY_VALUE_CONFIG.MESSAGES.EMPTY_AFTER_TRIMMING(fieldName));
    return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
  }

  if (SPECIAL_EMPTY_VALUES.includes(stringValue.toLowerCase())) {
    errors.push(EMPTY_VALUE_CONFIG.MESSAGES.SPECIAL_VALUE(fieldName, stringValue));
    return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
  }

  // Normalize known variants to 'g' for valid weight units
  const before = stringValue;
  const lower = stringValue.toLowerCase();
  
  // Check if it's a valid weight unit variant
  const validWeightUnits = ['g', 'gram', 'grams', 'kg', 'kgs', 'kilogram', 'kilograms'];
  const isValidWeightUnit = validWeightUnits.includes(lower);
  
  if (isValidWeightUnit) {
    const normalized = 'g';
    if (before !== normalized) {
      info.push(`${fieldName} normalized: '${before}' -> '${normalized}'`);
    }
    return { value: normalized, errors, warnings, info };
  }

  // If it's not a valid weight unit, return default empty value
  errors.push(`${fieldName} contains invalid value: '${stringValue}'`);
  return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
};
