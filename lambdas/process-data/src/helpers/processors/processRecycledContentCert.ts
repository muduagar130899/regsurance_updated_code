import { MAPPING_DICTIONARY, PROCESSING_REGEX, SPECIAL_EMPTY_VALUES, EMPTY_VALUE_CONFIG } from 'helpers';

export const processRecycledContentCert = (rawValue: any, fieldName: string = 'Recycled Content Certification (EN 15343)'): { value: string; errors: string[]; warnings: string[]; info: string[] } => {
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

  // Step 1: Check for EN15343 pattern first (case-insensitive)
  const en15343Pattern = /en15343|en-15343|en\s*15343/i;
  if (en15343Pattern.test(stringValue)) {
    return {
      value: 'Yes',
      errors,
      warnings: [],
      info: [`${fieldName} EN15343 pattern detected: '${stringValue}' -> 'Yes'`]
    };
  }

  // Step 2: Apply regex cleaning (remove special characters, keep alphanumeric)
  const cleanedValue = stringValue.replace(PROCESSING_REGEX.recycled_content_cert_en15343.pattern, PROCESSING_REGEX.recycled_content_cert_en15343.replacement);

  if (cleanedValue === '') {
    errors.push(`${fieldName} contains no valid characters after cleaning`);
    return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
  }

  // Step 3: Convert to lowercase for dictionary lookup
  const lowercaseValue = cleanedValue.toLowerCase();

  // Step 4: Check dictionary mapping
  if (lowercaseValue in MAPPING_DICTIONARY.recycled_content_cert_en15343) {
    const mappedValue = MAPPING_DICTIONARY.recycled_content_cert_en15343[lowercaseValue as keyof typeof MAPPING_DICTIONARY.recycled_content_cert_en15343];
    
    // Only log if there's an actual change
    if (stringValue !== mappedValue) {
      return {
        value: mappedValue,
        errors,
        warnings: [],
        info: [`${fieldName} normalized using dictionary: '${stringValue}' -> '${mappedValue}'`]
      };
    } else {
      return {
        value: mappedValue,
        errors,
        warnings: [],
        info: [] // No logging if no change
      };
    }
  }

  // Step 5: If no dictionary match, return the cleaned value with proper capitalization
  const capitalizedValue = cleanedValue.charAt(0).toUpperCase() + cleanedValue.slice(1).toLowerCase();

  // Log cleaning steps
  if (stringValue !== cleanedValue) {
    info.push(`Special characters removed from ${fieldName}: '${stringValue}' -> '${cleanedValue}'`);
  }

  if (cleanedValue !== capitalizedValue) {
    info.push(`${fieldName} capitalized: '${cleanedValue}' -> '${capitalizedValue}'`);
  }

  return { value: capitalizedValue, errors, warnings, info };
};
