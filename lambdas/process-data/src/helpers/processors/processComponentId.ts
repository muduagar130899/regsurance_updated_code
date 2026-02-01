import { PROCESSING_REGEX, SPECIAL_EMPTY_VALUES, EMPTY_VALUE_CONFIG } from 'helpers';

export const processComponentId = (rawValue: any, fieldName: string = 'Component ID'): { value: string; errors: string[]; warnings: string[]; info: string[] } => {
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

  // Step 1: Apply regex cleaning - keep only alphanumeric characters
  const cleanedValue = stringValue.replace(PROCESSING_REGEX.component_id.pattern, PROCESSING_REGEX.component_id.replacement);

  if (cleanedValue === '') {
    errors.push(`${fieldName} contains no valid alphanumeric characters`);
    return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
  }

  // Step 2: Log processing steps only when there's an actual change
  if (stringValue !== cleanedValue) {
    info.push(`${fieldName} cleaned: '${stringValue}' -> '${cleanedValue}'`);
  }

  return { value: cleanedValue, errors, warnings, info };
};
