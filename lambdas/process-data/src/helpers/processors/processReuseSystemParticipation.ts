import { MAPPING_DICTIONARY, PROCESSING_REGEX, SPECIAL_EMPTY_VALUES, EMPTY_VALUE_CONFIG } from 'helpers';

export const processReuseSystemParticipation = (rawValue: any, fieldName: string = 'Reuse System Participation?'): { value: string; errors: string[]; warnings: string[]; info: string[] } => {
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

  // Step 1: Apply regex cleaning (remove special characters and spaces, keep alphanumeric)
  const cleanedValue = stringValue.replace(PROCESSING_REGEX.reuse_system_participation.pattern, PROCESSING_REGEX.reuse_system_participation.replacement);

  if (cleanedValue === '') {
    errors.push(`${fieldName} contains no valid characters after cleaning`);
    return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
  }

  // Step 2: Convert to lowercase for dictionary lookup
  const lowercaseValue = cleanedValue.toLowerCase();

  // Step 3: Check dictionary mapping
  if (lowercaseValue in MAPPING_DICTIONARY.reuse_system_participation) {
    const mappedValue = MAPPING_DICTIONARY.reuse_system_participation[lowercaseValue as keyof typeof MAPPING_DICTIONARY.reuse_system_participation];
    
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
        info: []
      };
    }
  }

  // Step 4: If no dictionary match, validate that it's Yes or No
  const capitalizedValue = cleanedValue.charAt(0).toUpperCase() + cleanedValue.slice(1).toLowerCase();
  
  if (capitalizedValue !== 'Yes' && capitalizedValue !== 'No') {
    errors.push(`${fieldName} must be 'Yes' or 'No', got: '${stringValue}'`);
    return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
  }

  if (stringValue !== cleanedValue) {
    info.push(`Special characters removed from ${fieldName}: '${stringValue}' -> '${cleanedValue}'`);
  }

  if (cleanedValue !== capitalizedValue) {
    info.push(`${fieldName} capitalized: '${cleanedValue}' -> '${capitalizedValue}'`);
  }

  return { value: capitalizedValue, errors, warnings, info };
};
