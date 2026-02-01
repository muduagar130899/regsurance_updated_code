/**
 * Process Product Name - normalize to proper case with alphanumeric only
 * @param rawValue - Raw product name value from data
 * @returns Processed product name with proper formatting
 */
import { MAPPING_DICTIONARY, PROCESSING_REGEX, SPECIAL_EMPTY_VALUES, EMPTY_VALUE_CONFIG } from 'helpers';

export const processProductName = (rawValue: any, fieldName: string = 'Product name'): { value: string; errors: string[]; warnings: string[]; info: string[] } => {
  const errors: string[] = [];
  const warnings: string[] = [];
  const info: string[] = [];
  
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
  
  // Take only the first line before any newline characters
  const firstLine = stringValue.split(/\r\n|\r|\n/)[0]?.trim() ?? stringValue;

  // Also create a version where newlines are normalized to spaces for dictionary exact-match checks
  const normalizedValue = stringValue.replace(/\r\n|\r|\n/g, ' ').replace(/\s+/g, ' ').trim();
  
  // First, check if we have an exact match in our dictionary (using normalized-with-spaces)
  if (normalizedValue in MAPPING_DICTIONARY.product_name) {
    const mappedValue = MAPPING_DICTIONARY.product_name[normalizedValue as keyof typeof MAPPING_DICTIONARY.product_name];
    return { 
      value: mappedValue, 
      errors, 
      warnings: [],
      info: [`Product name normalized using dictionary: '${stringValue}' -> '${mappedValue}'`]
    };
  }
  
  // Extract the first meaningful token from the first line: keep only alphanumerics
  // Example: "Product 001" -> "Product001"
  const cleanedValue = firstLine.replace(PROCESSING_REGEX.product_name.pattern, PROCESSING_REGEX.product_name.replacement);
  
  if (cleanedValue === '') {
    errors.push('Product name contains no valid characters');
    return { value: '', errors, warnings, info };
  }
  
  // Capitalize first letter only
  const capitalizedValue = cleanedValue.charAt(0).toUpperCase() + cleanedValue.slice(1).toLowerCase();
  
  // Logging for transformations
  if (stringValue !== firstLine) {
    info.push(`First line extracted from ${fieldName}: '${stringValue}' -> '${firstLine}'`);
  }
  
  if (firstLine !== cleanedValue) {
    info.push(`Non-alphanumeric characters and spaces removed from ${fieldName}: '${firstLine}' -> '${cleanedValue}'`);
  }
  
  if (cleanedValue !== capitalizedValue) {
    info.push(`${fieldName} capitalized: '${cleanedValue}' -> '${capitalizedValue}'`);
  }
  
  return { value: capitalizedValue, errors, warnings, info };
};
