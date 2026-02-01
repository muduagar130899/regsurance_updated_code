/**
 * Process SKU code - extract only numeric characters with dictionary lookup
 * @param rawValue - Raw SKU value from data
 * @returns Processed SKU code with only numeric characters
 */
import { MAPPING_DICTIONARY, PROCESSING_REGEX, SPECIAL_EMPTY_VALUES, EMPTY_VALUE_CONFIG } from 'helpers';

export const processSKUCode = (rawValue: any, fieldName: string = 'SKU code'): { value: string; errors: string[]; warnings: string[]; info: string[] } => {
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
  if (stringValue in MAPPING_DICTIONARY.sku) {
    const mappedValue = MAPPING_DICTIONARY.sku[stringValue as keyof typeof MAPPING_DICTIONARY.sku];
    return { 
      value: mappedValue, 
      errors, 
      warnings: [],
      info: [`SKU normalized using dictionary: '${stringValue}' -> '${mappedValue}'`]
    };
  }
  
  // If no dictionary match, extract only numeric characters
  const numericOnly = stringValue.replace(PROCESSING_REGEX.sku.pattern, PROCESSING_REGEX.sku.replacement);
  
  if (numericOnly === '') {
    errors.push('SKU code contains no numeric characters');
    return { value: '', errors, warnings, info };
  }
  
  // Check if original had non-numeric characters
  if (stringValue !== numericOnly) {
    info.push(`Non-numeric characters removed from SKU: '${stringValue}' -> '${numericOnly}'`);
  } else {
    info.push('SKU processed successfully - no changes needed');
  }
  
  return { value: numericOnly, errors, warnings, info };
};
