import { PROCESSING_REGEX, SPECIAL_EMPTY_VALUES, EMPTY_VALUE_CONFIG } from 'helpers';

export const processCompositeMaterial3Pct = (rawValue: any, fieldName: string = 'Composite Material 3 (%)'): { value: string; errors: string[]; warnings: string[]; info: string[] } => {
  const errors: string[] = [];
  const warnings: string[] = [];
  const info: string[] = [];

  // Handle all empty/null cases first
  if (rawValue === undefined || rawValue === null || rawValue === '') {
    errors.push(EMPTY_VALUE_CONFIG.MESSAGES.EMPTY(fieldName));
    return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
  }

  const stringValue = String(rawValue).trim();

  // Check if trimmed value is empty
  if (stringValue === '') {
    errors.push(EMPTY_VALUE_CONFIG.MESSAGES.EMPTY_AFTER_TRIMMING(fieldName));
    return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
  }

  // Handle special values that should be treated as empty
  if (SPECIAL_EMPTY_VALUES.includes(stringValue.toLowerCase())) {
    errors.push(EMPTY_VALUE_CONFIG.MESSAGES.SPECIAL_VALUE(fieldName, stringValue));
    return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
  }

  // Handle N/A specifically
  if (stringValue.toLowerCase() === 'n/a' || stringValue.toLowerCase() === 'na') {
    errors.push(EMPTY_VALUE_CONFIG.MESSAGES.SPECIAL_VALUE(fieldName, stringValue));
    return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
  }

  // Step 1: Extract numeric value using regex (keep only digits and decimal point)
  const numericValue = stringValue.replace(PROCESSING_REGEX.composite_material_3_pct.pattern, PROCESSING_REGEX.composite_material_3_pct.replacement);

  if (numericValue === '' || numericValue === '.') {
    errors.push(`${fieldName} contains no valid numeric characters`);
    return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
  }

  // Step 2: Convert to number
  let parsedValue = parseFloat(numericValue);

  if (isNaN(parsedValue)) {
    errors.push(`Invalid numeric value for ${fieldName}: '${stringValue}'`);
    return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
  }

  // Step 3: Handle different input formats
  const originalInput = stringValue;
  
  // Check if input was a percentage (contains %)
  if (originalInput.includes('%')) {
    // If it's already a percentage, keep as is (25% -> 25)
    info.push(`${fieldName} percentage symbol removed: '${originalInput}' -> '${parsedValue}'`);
  }
  // Check if input had "pct" or similar text (these are typically percentages)
  else if (originalInput.toLowerCase().includes('pct') || originalInput.toLowerCase().includes('percent')) {
    info.push(`${fieldName} percentage text removed: '${originalInput}' -> '${parsedValue}'`);
  }
  // Check if input had special characters like ~ or >
  else if (originalInput.includes('~') || originalInput.includes('>') || originalInput.includes('<')) {
    info.push(`${fieldName} special characters removed: '${originalInput}' -> '${parsedValue}'`);
  }
  // For pure decimals (0.25), keep as is - no conversion
  else if (originalInput.includes('.') && parsedValue < 1) {
    info.push(`${fieldName} decimal value kept as is: '${originalInput}' -> '${parsedValue}'`);
  }

  // Step 4: Validate range (0-100) with special handling for values > 100
  if (parsedValue < 0) {
    warnings.push(`${fieldName} was negative, converted to 0: ${parsedValue}`);
    parsedValue = 0;
  } else if (parsedValue > 100) {
    // Special catch: values over 100 should be treated as empty and logged as error
    errors.push(`${fieldName} value exceeds 100% (${parsedValue}), treated as empty`);
    return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
  }

  // Step 5: Round to 2 decimal places for consistency
  const finalValue = Math.round(parsedValue * 100) / 100;

  // Step 6: Return as string (numeric value only)
  const valueStr = Number.isInteger(finalValue) ? String(finalValue) : String(finalValue);

  return { value: valueStr, errors, warnings, info };
};
