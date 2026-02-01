import { PROCESSING_REGEX, SPECIAL_EMPTY_VALUES, EMPTY_VALUE_CONFIG } from 'helpers';

export const processDimensionsLength = (rawValue: any, fieldName: string = 'Dimensions Length (mm)'): { value: string; errors: string[]; warnings: string[]; info: string[] } => {
  const errors: string[] = [];
  const warnings: string[] = [];
  const info: string[] = [];

  // Handle all empty/null cases first
  if (rawValue === undefined || rawValue === null || rawValue === '') {
    errors.push(EMPTY_VALUE_CONFIG.MESSAGES.EMPTY(fieldName));
    return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
  }

  let stringValue = String(rawValue).trim();
  const originalInput = stringValue;
  
  if (stringValue === '') {
    errors.push(EMPTY_VALUE_CONFIG.MESSAGES.EMPTY_AFTER_TRIMMING(fieldName));
    return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
  }

  const lower = stringValue.toLowerCase();
  if (SPECIAL_EMPTY_VALUES.includes(lower)) {
    errors.push(EMPTY_VALUE_CONFIG.MESSAGES.SPECIAL_VALUE(fieldName, stringValue));
    return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
  }

  // Normalize decimal comma to dot
  if (stringValue.includes(',')) {
    const before = stringValue;
    stringValue = stringValue.replace(/,/g, '.');
    info.push(`${fieldName} decimal comma replaced: '${before}' -> '${stringValue}'`);
  }

  // Extract only numeric value (remove any text, units, etc.)
  const numericValue = stringValue.replace(PROCESSING_REGEX.dimensions_length_mm.pattern, PROCESSING_REGEX.dimensions_length_mm.replacement);

  if (numericValue === '' || numericValue === '.') {
    errors.push(`${fieldName} contains no valid numeric value`);
    return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
  }

  let value = parseFloat(numericValue);
  if (isNaN(value)) {
    errors.push(`Invalid numeric value for ${fieldName}: '${stringValue}'`);
    return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
  }

  // Ensure non-negative
  if (value < 0) {
    warnings.push(`${fieldName} was negative, converted to 0`);
    value = 0;
  }

  // Return as string (numeric value only, already in millimeters)
  const valueStr = Number.isInteger(value) ? String(value) : String(value);

  if (originalInput !== valueStr) {
    info.push(`${fieldName} extracted numeric value: '${originalInput}' -> '${valueStr}'`);
  }

  return { value: valueStr, errors, warnings, info };
};
