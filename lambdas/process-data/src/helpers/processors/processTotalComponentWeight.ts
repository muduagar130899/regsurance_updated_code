import { SPECIAL_EMPTY_VALUES, EMPTY_VALUE_CONFIG } from 'helpers';
import { processComponentCount } from './processComponentCount';
import { processComponentWeight } from './processComponentWeight';
import { getDisplayNameForField } from '../headerMapping';

/**
 * Helper function to extract numeric value from processed result
 * 
 * @description
 * Validates and extracts a numeric value from processed data. Filters out invalid values
 * such as empty strings, default empty markers ("-"), null, undefined, or non-positive numbers.
 * 
 * @param {any} processedValue - The processed value to extract numeric from
 *   - Can be: string, number, null, undefined, or "-" (default empty value)
 *   - Examples:
 *     - Valid: "2", "36.67", 2, 36.67, "73.34"
 *     - Invalid: "-", "", null, undefined, "0", "-5", "abc"
 * 
 * @returns {number | undefined} The extracted numeric value if valid, undefined otherwise
 *   - Returns undefined for: empty strings, "-", null, undefined, NaN, or values <= 0
 *   - Returns number for: valid positive numeric values
 *   - Examples:
 *     - extractNumericValue("2") → 2
 *     - extractNumericValue("36.67") → 36.67
 *     - extractNumericValue("-") → undefined
 *     - extractNumericValue("") → undefined
 *     - extractNumericValue(null) → undefined
 *     - extractNumericValue("0") → undefined (non-positive)
 * 
 * @example
 * // Valid values
 * extractNumericValue("2") // Returns: 2
 * extractNumericValue(36.67) // Returns: 36.67
 * extractNumericValue("73.34") // Returns: 73.34
 * 
 * // Invalid values (returns undefined)
 * extractNumericValue("-") // Returns: undefined
 * extractNumericValue("") // Returns: undefined
 * extractNumericValue(null) // Returns: undefined
 * extractNumericValue(0) // Returns: undefined (non-positive)
 */
const extractNumericValue = (processedValue: any): number | undefined => {
  if (processedValue === undefined || processedValue === null || processedValue === '') {
    return undefined;
  }
  if (processedValue === '-') {
    return undefined;
  }
  const num = typeof processedValue === 'string' ? parseFloat(processedValue) : processedValue;
  if (isNaN(num) || num <= 0) {
    return undefined;
  }
  return num;
};

/**
 * Finds raw value from rowData using column mapping with case-insensitive fallback
 */
const findRawValueFromRowData = (
  rowData: any,
  mapping: { original: string; refined?: string }
): any => {
  const { original, refined } = mapping;
  let rawValue = rowData[original] ?? (refined ? rowData[refined] : undefined);
  
  if (rawValue === undefined && original) {
    const lowerOriginal = original.toLowerCase();
    const lowerRefined = refined?.toLowerCase();
    for (const key of Object.keys(rowData)) {
      const lowerKey = key.toLowerCase();
      if (lowerKey === lowerOriginal || (lowerRefined && lowerKey === lowerRefined)) {
        rawValue = rowData[key];
        break;
      }
    }
  }
  
  return rawValue;
};

/**
 * Processes and calculates total component weight from component count and component weight
 * 
 * @description
 * Processes the total component weight field by:
 * 1. Validating the raw input value
 * 2. Extracting component count and component weight from multiple sources (priority-based)
 * 3. Calculating total weight as: componentCount × componentWeight
 * 4. Returning "-" (default empty value) if either componentCount or componentWeight is invalid
 * 
 * Processing Logic:
 * - Uses processed/cleaned values when available (from processedRow)
 * - Falls back to processing raw values from rowData when needed
 * - Calculates: componentCount × componentWeight = totalComponentWeight
 * - Example: 2 × 36.67 = 73.34
 * 
 * Priority Order for Getting Component Count/Weight:
 * 1. Direct values in opts (componentCount, componentWeight)
 * 2. Already-processed values in processedRow (components_count, component_weight_g)
 * 3. Process raw values from rowData on-the-fly using processComponentCount/processComponentWeight
 * 
 * @param {any} rawValue - The raw input value for total component weight
 *   - Examples: "73.34", "73.34g", "0.07334kg", "", null, undefined, "-"
 * 
 * @param {string} fieldName - Display name for the field (default: 'Total Component Weight (g)')
 *   - Used in error/warning/info messages
 * 
 * @param {Object} [opts] - Optional parameters for cross-field calculation
 * @param {string | number} [opts.componentCount] - Pre-processed component count value
 *   - Examples: "2", 2, "-", undefined
 * @param {string | number} [opts.componentWeight] - Pre-processed component weight value (in grams)
 *   - Examples: "36.67", 36.67, "-", undefined
 * @param {Object} [opts.rowData] - Raw row data from Excel file
 *   - Contains original column names and values
 *   - Example: { "number of packaging components": "2", "packaging component weight (single unit) in grams": "36.67" }
 * @param {Object} [opts.processedRow] - Already-processed row data
 *   - Contains cleaned/processed values with backend field names
 *   - Example: { components_count: "2", component_weight_g: "36.67" }
 * @param {Object} [opts.structuredMapping] - Header mapping structure
 *   - Maps original Excel column names to backend field names
 *   - Used to find column names for component count and weight
 * 
 * @returns {Promise<Object>} Processing result object
 * @returns {string} returns.value - The processed total component weight value
 *   - Valid: "73.34", "100", "0"
 *   - Invalid/Empty: "-" (default empty value)
 *   - Examples:
 *     - Input: rawValue="73.34", componentCount=2, componentWeight=36.67 → Returns: "73.34"
 *     - Input: rawValue="", componentCount=2, componentWeight=36.67 → Returns: "-" (rawValue empty)
 *     - Input: rawValue="73.34", componentCount="-", componentWeight=36.67 → Returns: "-" (componentCount invalid)
 *     - Input: rawValue="73.34", componentCount=2, componentWeight="" → Returns: "-" (componentWeight invalid)
 * @returns {string[]} returns.errors - Array of error messages
 *   - Example: ["Total Component Weight (g) cannot be calculated: component count or component weight is missing or invalid"]
 * @returns {string[]} returns.warnings - Array of warning messages
 *   - Example: ["Could not calculate Total Component Weight (g) from component count and weight: ..."]
 * @returns {string[]} returns.info - Array of informational messages
 *   - Example: ["Total Component Weight (g) calculated from component count (2) × component weight (36.67g) = 73.34g"]
 * 
 * @example
 * // Example 1: Valid calculation with processed values
 * const result = await processTotalComponentWeight("73.34", "Total Component Weight (g)", {
 *   processedRow: {
 *     components_count: "2",
 *     component_weight_g: "36.67"
 *   }
 * });
 * // Returns: { value: "73.34", errors: [], warnings: [], info: ["...calculated from component count (2) × component weight (36.67g) = 73.34g"] }
 * 
 * @example
 * // Example 2: Invalid - componentCount is "-"
 * const result = await processTotalComponentWeight("73.34", "Total Component Weight (g)", {
 *   processedRow: {
 *     components_count: "-",  // Invalid
 *     component_weight_g: "36.67"
 *   }
 * });
 * // Returns: { value: "-", errors: ["Total Component Weight (g) cannot be calculated: component count or component weight is missing or invalid"], warnings: [], info: [] }
 * 
 * @example
 * // Example 3: Process raw values from rowData
 * const result = await processTotalComponentWeight("73.34", "Total Component Weight (g)", {
 *   rowData: {
 *     "number of packaging components": "2",
 *     "packaging component weight (single unit) in grams": "36.67"
 *   },
 *   structuredMapping: {
 *     components_count: { original: "number of packaging components", refined: "number of packaging components" },
 *     component_weight_g: { original: "packaging component weight (single unit) in grams", refined: "packaging component weight (single unit) in grams" }
 *   }
 * });
 * // Returns: { value: "73.34", errors: [], warnings: [], info: ["...calculated from component count (2) × component weight (36.67g) = 73.34g"] }
 * 
 * @example
 * // Example 4: Calculation logic
 * // If componentCount = 2 and componentWeight = 36.67
 * // Then totalComponentWeight = 2 × 36.67 = 73.34
 * const result = await processTotalComponentWeight("73.34", "Total Component Weight (g)", {
 *   componentCount: "2",
 *   componentWeight: "36.67"
 * });
 * // Returns: { value: "73.34", ... }
 */
export const processTotalComponentWeight = async (
  rawValue: any,
  fieldName: string = 'Total Component Weight (g)',
  opts?: {
    componentCount?: string | number;
    componentWeight?: string | number;
    rowData?: any;
    processedRow?: any;
    structuredMapping?: any;
  }
): Promise<{ value: string; errors: string[]; warnings: string[]; info: string[] }> => {
  const errors: string[] = [];
  const warnings: string[] = [];
  const info: string[] = [];

  // Check if rawValue is empty or invalid
  const isRawValueEmpty = rawValue === undefined || rawValue === null || rawValue === '';
  let stringValue = isRawValueEmpty ? '' : String(rawValue).trim();
  const isRawValueEmptyAfterTrim = stringValue === '';
  
  // Check for special empty values
  let isSpecialEmptyValue = false;
  if (!isRawValueEmptyAfterTrim) {
    const lower = stringValue.toLowerCase();
    isSpecialEmptyValue = SPECIAL_EMPTY_VALUES.includes(lower);
  }

  // Cross-field calculation: Get component count and weight from various sources FIRST
  // This allows us to calculate even if rawValue is empty
  let componentCount: number | undefined;
  let componentWeight: number | undefined;

  // Priority 1: Check if already provided in opts (processed values)
  if (opts?.componentCount) {
    componentCount = extractNumericValue(opts.componentCount);
  }
  if (opts?.componentWeight) {
    componentWeight = extractNumericValue(opts.componentWeight);
  }

  // Priority 2: Check processedRow for already-processed values
  // Note: processedRow is built incrementally, so values might not be there yet if this field is processed before them
  if ((componentCount === undefined || componentWeight === undefined) && opts?.processedRow) {
    if (componentCount === undefined && opts.processedRow['components_count'] !== undefined) {
      componentCount = extractNumericValue(opts.processedRow['components_count']);
    }
    if (componentWeight === undefined && opts.processedRow['component_weight_g'] !== undefined) {
      componentWeight = extractNumericValue(opts.processedRow['component_weight_g']);
    }
  }

  // Priority 3: Process raw values from rowData if needed
  // This is critical when total_component_weight is processed before components_count/component_weight_g
  if ((componentCount === undefined || componentWeight === undefined) && opts?.rowData && opts?.structuredMapping) {
    // Find column names for component count and weight
    const componentCountMapping = Object.entries(opts.structuredMapping).find(
      ([fieldName]) => fieldName === 'components_count'
    );
    const componentWeightMapping = Object.entries(opts.structuredMapping).find(
      ([fieldName]) => fieldName === 'component_weight_g'
    );

    // Process component count if needed
    if (componentCount === undefined && componentCountMapping) {
      const countMapping = componentCountMapping[1] as any;
      const rawCountValue = findRawValueFromRowData(opts.rowData, countMapping);
      
      if (rawCountValue !== undefined && rawCountValue !== null && rawCountValue !== '') {
        const countResult = await processComponentCount(rawCountValue, getDisplayNameForField('components_count'));
        componentCount = extractNumericValue(countResult.value);
      }
    }

    // Process component weight if needed
    if (componentWeight === undefined && componentWeightMapping) {
      const weightMapping = componentWeightMapping[1] as any;
      const rawWeightValue = findRawValueFromRowData(opts.rowData, weightMapping);
      
      // Find weight unit (case-insensitive)
      let rawWeightUnit = opts.rowData['weight unit'] ?? opts.rowData['Weight Unit'];
      if (rawWeightUnit === undefined) {
        const weightUnitKeys = Object.keys(opts.rowData).filter(key => {
          const lowerKey = key.toLowerCase();
          return lowerKey.includes('weight') && lowerKey.includes('unit');
        });
        if (weightUnitKeys.length > 0) {
          rawWeightUnit = opts.rowData[weightUnitKeys[0]];
        }
      }
      
      if (rawWeightValue !== undefined && rawWeightValue !== null && rawWeightValue !== '') {
        const weightResult = processComponentWeight(
          rawWeightValue,
          getDisplayNameForField('component_weight_g'),
          { weightUnit: rawWeightUnit }
        );
        componentWeight = extractNumericValue(weightResult.value);
      }
    }
  }

  // If we have both componentCount and componentWeight, calculate the value
  let calculatedValue: number | undefined;
  if (componentCount !== undefined && componentWeight !== undefined) {
    try {
      calculatedValue = componentCount * componentWeight;
      info.push(`${fieldName} calculated from component count (${componentCount}) × component weight (${componentWeight}g) = ${calculatedValue}g`);
    } catch (err) {
      warnings.push(`Could not calculate ${fieldName} from component count and weight: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  }

  // If rawValue is empty/invalid, use calculated value if available, otherwise return "-"
  if (isRawValueEmpty || isRawValueEmptyAfterTrim || isSpecialEmptyValue) {
    if (calculatedValue !== undefined) {
      return { value: String(calculatedValue), errors, warnings, info };
    }
    
    // Can't calculate and rawValue is empty - return "-"
    if (isRawValueEmpty) {
      errors.push(EMPTY_VALUE_CONFIG.MESSAGES.EMPTY(fieldName));
    } else if (isRawValueEmptyAfterTrim) {
      errors.push(EMPTY_VALUE_CONFIG.MESSAGES.EMPTY_AFTER_TRIMMING(fieldName));
    } else if (isSpecialEmptyValue) {
      errors.push(EMPTY_VALUE_CONFIG.MESSAGES.SPECIAL_VALUE(fieldName, stringValue));
    }
    if (componentCount === undefined || componentWeight === undefined) {
      errors.push(`${fieldName} cannot be calculated: component count or component weight is missing or invalid`);
    }
    return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
  }

  // Process rawValue if it's not empty. Normalize decimal comma to dot
  if (stringValue.includes(',')) {
    const before = stringValue;
    stringValue = stringValue.replace(/,/g, '.');
    info.push(`${fieldName} decimal comma replaced: '${before}' -> '${stringValue}'`);
  }

  // Detect units - should be in grams (g)
  const hasKg = /\bkg\b|\bkilograms?\b/i.test(stringValue);

  // Extract numeric value
  const numericMatch = stringValue.match(/\d+(?:\.\d+)?/);
  if (!numericMatch) {
    if (calculatedValue !== undefined) {
      errors.push(`${fieldName} contains no valid numeric value, using calculated value`);
      return { value: String(calculatedValue), errors, warnings, info };
    }
    errors.push(`${fieldName} contains no valid numeric value`);
    return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
  }

  let value = parseFloat(numericMatch[0]);
  if (isNaN(value)) {
    if (calculatedValue !== undefined) {
      errors.push(`Invalid numeric value for ${fieldName}: '${stringValue}', using calculated value`);
      return { value: String(calculatedValue), errors, warnings, info };
    }
    errors.push(`Invalid numeric value for ${fieldName}: '${stringValue}'`);
    return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
  }

  // Convert kg to grams if needed
  if (hasKg) {
    const before = value;
    value = value * 1000;
    info.push(`${fieldName} converted from kg to g: ${before}kg -> ${value}g`);
  }

  // If we have a calculated value, compare and use the better one
  if (calculatedValue !== undefined) {
    // If calculated value differs significantly from input, use calculated value
    const difference = Math.abs(value - calculatedValue);
    const tolerance = value * 0.1; // 10% tolerance
    
    if (difference > tolerance || value === 0) {
      value = calculatedValue;
      info.push(`${fieldName} calculated value (${calculatedValue}g) used instead of input value`);
    }
  } else {
    // No calculated value available - if componentCount or componentWeight is invalid, return "-"
    // This enforces the requirement: if either is invalid, return "-" instead of using rawValue
    if (componentCount === undefined || componentWeight === undefined) {
      errors.push(`${fieldName} cannot be calculated: component count or component weight is missing or invalid`);
      return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
    }
  }

  // Ensure non-negative
  if (value < 0) {
    warnings.push(`${fieldName} was negative, converted to 0`);
    value = 0;
  }

  return { value: String(value), errors, warnings, info };
};
