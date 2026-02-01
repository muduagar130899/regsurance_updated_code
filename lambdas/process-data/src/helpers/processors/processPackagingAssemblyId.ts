/**
 * Process Packaging Assembly ID - normalize to uppercase alphanumeric format
 * @param rawValue - Raw packaging assembly ID value from data
 * @returns Processed packaging assembly ID with proper formatting
 */
import { MAPPING_DICTIONARY, PROCESSING_REGEX, SPECIAL_EMPTY_VALUES, EMPTY_VALUE_CONFIG } from 'helpers';

export const processPackagingAssemblyId = (rawValue: any, fieldName: string = 'Packaging Assembly ID'): { value: string; errors: string[]; warnings: string[]; info: string[] } => {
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
  
  // First, check if we have an exact match in our dictionary
  if (stringValue in MAPPING_DICTIONARY.packaging_assembly_id) {
    const mappedValue = MAPPING_DICTIONARY.packaging_assembly_id[stringValue as keyof typeof MAPPING_DICTIONARY.packaging_assembly_id];
    return { 
      value: mappedValue, 
      errors, 
      warnings: [],
      info: [`Packaging Assembly ID normalized using dictionary: '${stringValue}' -> '${mappedValue}'`]
    };
  }
  
  // If no dictionary match, apply regex processing
  const cleanedValue = stringValue.replace(PROCESSING_REGEX.packaging_assembly_id.pattern, PROCESSING_REGEX.packaging_assembly_id.replacement);
  
  if (cleanedValue === '') {
    errors.push('Packaging Assembly ID contains no valid characters');
    return { value: '', errors, warnings, info };
  }
  
  // Convert to uppercase
  const uppercaseValue = cleanedValue.toUpperCase();
  
  // Check if original had non-alphanumeric characters
  if (stringValue !== cleanedValue) {
    info.push(`Non-alphanumeric characters removed from Packaging Assembly ID: '${stringValue}' -> '${cleanedValue}'`);
  }
  
  if (cleanedValue !== uppercaseValue) {
    info.push(`Packaging Assembly ID converted to uppercase: '${cleanedValue}' -> '${uppercaseValue}'`);
  }
  
  return { value: uppercaseValue, errors, warnings, info };
};
