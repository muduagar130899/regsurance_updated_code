import { MAPPING_DICTIONARY, PROCESSING_REGEX, SPECIAL_EMPTY_VALUES, EMPTY_VALUE_CONFIG } from 'helpers';

export const processUNCertified = (rawValue: any, fieldName: string = 'UN Certification'): { value: string; errors: string[]; warnings: string[]; info: string[] } => {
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

  const lowercaseValue = stringValue.toLowerCase();

  // Check dictionary mapping first
  if (lowercaseValue in MAPPING_DICTIONARY.un_certified) {
    const mappedValue = MAPPING_DICTIONARY.un_certified[lowercaseValue as keyof typeof MAPPING_DICTIONARY.un_certified];
    if (stringValue !== mappedValue) {
      info.push(`${fieldName} normalized using dictionary: '${stringValue}' -> '${mappedValue}'`);
    }
    return { 
      value: mappedValue, 
      errors, 
      warnings: [],
      info
    };
  }

  // Check for UN certification patterns using regex
  const unPattern = /UN\s*\d+[A-Z]\/[A-Z]\d+\/[A-Z]/i;
  if (unPattern.test(stringValue)) {
    info.push(`${fieldName} detected UN certification pattern: '${stringValue}' -> 'Yes'`);
    return { 
      value: 'Yes', 
      errors, 
      warnings: [],
      info
    };
  }

  // Apply regex cleaning (keep alphanumeric and spaces)
  const cleanedValue = stringValue.replace(PROCESSING_REGEX.un_certified.pattern, PROCESSING_REGEX.un_certified.replacement);

  if (cleanedValue === '') {
    errors.push(`${fieldName} contains no valid characters`);
    return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
  }

  // Check dictionary again with cleaned value
  const lowercaseCleanedValue = cleanedValue.toLowerCase();
  if (lowercaseCleanedValue in MAPPING_DICTIONARY.un_certified) {
    const mappedValue = MAPPING_DICTIONARY.un_certified[lowercaseCleanedValue as keyof typeof MAPPING_DICTIONARY.un_certified];
    return {
      value: mappedValue,
      errors,
      warnings: [],
      info: [`${fieldName} cleaned and normalized: '${stringValue}' -> '${cleanedValue}' -> '${mappedValue}'`]
    };
  }

  // If no mapping found, return cleaned value as-is
  if (stringValue !== cleanedValue) {
    info.push(`${fieldName} cleaned: '${stringValue}' -> '${cleanedValue}'`);
  }

  return { value: cleanedValue, errors, warnings, info };
};
