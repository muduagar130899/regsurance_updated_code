import { SPECIAL_EMPTY_VALUES, EMPTY_VALUE_CONFIG } from 'helpers';

export const processComponentWeight = (
  rawValue: any,
  fieldName: string = 'Component Weight (g)',
  opts?: { weightUnit?: string }
): { value: string; errors: string[]; warnings: string[]; info: string[] } => {
  const errors: string[] = [];
  const warnings: string[] = [];
  const info: string[] = [];

  // Empty checks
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

  // Detect units
  const hasKg = /kg\b/i.test(stringValue);
  const hasGramWord = /\bgrams?\b|\bgram\b|\bg\b/i.test(stringValue);

  // Negative handling: if a minus before number, return 0
  if (/[-]\s*\d/.test(stringValue)) {
    warnings.push(`${fieldName} negative value detected: '${originalInput}' -> '0'`);
    return { value: '0', errors, warnings, info };
  }

  // Extract only the first numeric token (avoid concatenating later numbers like "for 2 labels")
  const tokenMatch = stringValue.match(/\d+(?:\.\d+)?/);
  if (!tokenMatch) {
    errors.push(`${fieldName} contains no valid numeric token`);
    return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
  }
  const numericToken = tokenMatch[0];
  
  // Check if there's additional text beyond the weight value (indicating complex input)
  const cleanWeightPattern = /^\s*\d+(?:\.\d+)?\s*(?:g|gram|grams|kg|kilogram|kilograms)?\s*$/i;
  const hasAdditionalText = !cleanWeightPattern.test(stringValue);
  
  if (hasAdditionalText) {
    errors.push(`${fieldName} is invalid, defaulting from '${stringValue}' -> '-'`);
    return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
  }

  let value = parseFloat(numericToken);
  if (isNaN(value)) {
    errors.push(`Invalid numeric value for ${fieldName}: '${stringValue}'`);
    return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
  }

  // Unit conversion: kg -> g
  if (hasKg) {
    const before = value;
    value = value * 1000;
    info.push(`${fieldName} converted from kg to g: ${before}kg -> ${value}g`);
  }

  // Cross-field conversion: if explicit unit column says kg
  if (!hasKg && !hasGramWord && opts && opts.weightUnit) {
    const unit = String(opts.weightUnit).trim();
    const isKgUnit = /^(kg)\b/i.test(unit);
    if (isKgUnit) {
      const before = value;
      value = value * 1000;
      info.push(`${fieldName} converted from kg to g due to Weight Unit column: ${before} -> ${value}g`);
    }
  }

  // Ensure non-negative (already handled negatives, but safeguard)
  if (value < 0) {
    warnings.push(`${fieldName} was negative, converted to 0`);
    value = 0;
  }

  // Return as string, keep natural precision
  const valueStr = Number.isInteger(value) ? String(value) : String(value);

  return { value: valueStr, errors, warnings, info };
};


