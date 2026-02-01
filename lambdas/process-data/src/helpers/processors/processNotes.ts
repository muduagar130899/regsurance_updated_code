import { MAPPING_DICTIONARY, PROCESSING_REGEX, SPECIAL_EMPTY_VALUES, EMPTY_VALUE_CONFIG } from 'helpers';

export const processNotes = (rawValue: any, fieldName: string = 'Notes'): { value: string; errors: string[]; warnings: string[]; info: string[] } => {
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

  // Step 1: Basic text cleaning - remove excessive whitespace and normalize line breaks
  const cleanedValue = stringValue
    .replace(/\r\n/g, '\n')  // Normalize line endings
    .replace(/\r/g, '\n')     // Convert old Mac line endings
    .replace(/\n{3,}/g, '\n\n')  // Limit consecutive line breaks to max 2
    .replace(/[ \t]+/g, ' ')  // Replace multiple spaces/tabs with single space
    .trim();

  if (cleanedValue === '') {
    errors.push(`${fieldName} contains no valid content after cleaning`);
    return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
  }

  // Step 2: Log processing steps only when there's an actual change
  if (stringValue !== cleanedValue) {
    info.push(`${fieldName} text cleaned: '${stringValue}' -> '${cleanedValue}'`);
  }

  // For now, just return the cleaned value
  // TODO: Add specific processing logic as needed (e.g., spell checking, formatting, etc.)
  
  return { value: cleanedValue, errors, warnings, info };
};
