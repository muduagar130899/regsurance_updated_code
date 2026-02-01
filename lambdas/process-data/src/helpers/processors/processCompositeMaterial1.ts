import { MAPPING_DICTIONARY, PROCESSING_REGEX, SPECIAL_EMPTY_VALUES, EMPTY_VALUE_CONFIG } from 'helpers';

export const processCompositeMaterial1 = (rawValue: any, fieldName: string = 'Composite Material 1 (Primary)'): { value: string; errors: string[]; warnings: string[]; info: string[] } => {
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
  if (lowercaseValue in MAPPING_DICTIONARY.composite_material_1_name) {
    const mappedValue = MAPPING_DICTIONARY.composite_material_1_name[lowercaseValue as keyof typeof MAPPING_DICTIONARY.composite_material_1_name];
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

  // Apply regex cleaning (keep alphanumeric, spaces, and hyphens)
  const cleanedValue = stringValue.replace(PROCESSING_REGEX.composite_material_1_name.pattern, PROCESSING_REGEX.composite_material_1_name.replacement);

  if (cleanedValue === '') {
    errors.push(`${fieldName} contains no valid characters`);
    return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
  }

  // Check dictionary again with cleaned value
  const lowercaseCleanedValue = cleanedValue.toLowerCase();
  if (lowercaseCleanedValue in MAPPING_DICTIONARY.composite_material_1_name) {
    const mappedValue = MAPPING_DICTIONARY.composite_material_1_name[lowercaseCleanedValue as keyof typeof MAPPING_DICTIONARY.composite_material_1_name];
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
