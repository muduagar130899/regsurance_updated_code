import { PROCESSING_REGEX, SPECIAL_EMPTY_VALUES, EMPTY_VALUE_CONFIG } from 'helpers';

export const processLegacyCode = (rawValue: any, fieldName: string = 'Legacy Reference Code'): { value: string; errors: string[]; warnings: string[]; info: string[] } => {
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

  // Step 1: Apply regex cleaning to extract alphanumeric characters and hyphens
  const cleanedValue = stringValue.replace(PROCESSING_REGEX.legacy_code.pattern, PROCESSING_REGEX.legacy_code.replacement);

  if (cleanedValue === '') {
    errors.push(`${fieldName} contains no valid alphanumeric characters`);
    return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
  }

  // Step 2: Standardize format to LG-XXXX pattern
  let standardizedValue = cleanedValue;

  // Check if it starts with 'legacy' (case insensitive) and extract the number part
  if (/^legacy/i.test(cleanedValue)) {
    const numberMatch = cleanedValue.match(/\d+/);
    if (numberMatch) {
      standardizedValue = `LG-${numberMatch[0]}`;
      if (stringValue !== standardizedValue) {
        info.push(`${fieldName} legacy format detected and standardized: '${stringValue}' -> '${standardizedValue}'`);
      }
    } else {
      // If no number found, just use LG prefix
      standardizedValue = `LG-${cleanedValue.replace(/^legacy/i, '').replace(/[^0-9]/g, '')}`;
      if (standardizedValue === 'LG-') {
        standardizedValue = 'LG-UNKNOWN';
      }
      if (stringValue !== standardizedValue) {
        info.push(`${fieldName} legacy format detected and standardized: '${stringValue}' -> '${standardizedValue}'`);
      }
    }
  }
  // Check if it starts with 'lg' (case insensitive) and ensure proper format
  else if (/^lg/i.test(cleanedValue)) {
    // Extract the number part after 'lg'
    const numberMatch = cleanedValue.match(/^lg[^0-9]*(\d+)/i);
    if (numberMatch) {
      standardizedValue = `LG-${numberMatch[1]}`;
      if (stringValue !== standardizedValue) {
        info.push(`${fieldName} LG format detected and standardized: '${stringValue}' -> '${standardizedValue}'`);
      }
    } else {
      // If no number found, keep as is but ensure LG- prefix
      standardizedValue = cleanedValue.replace(/^lg/i, 'LG-');
      if (stringValue !== standardizedValue) {
        info.push(`${fieldName} LG format detected and standardized: '${stringValue}' -> '${standardizedValue}'`);
      }
    }
  }
  // If it doesn't start with legacy or lg, assume it's a number and add LG- prefix
  else {
    const numberMatch = cleanedValue.match(/\d+/);
    if (numberMatch) {
      standardizedValue = `LG-${numberMatch[0]}`;
      if (stringValue !== standardizedValue) {
        info.push(`${fieldName} number format detected and standardized: '${stringValue}' -> '${standardizedValue}'`);
      }
    } else {
      // If no number found, add LG- prefix to cleaned value
      standardizedValue = `LG-${cleanedValue}`;
      if (stringValue !== standardizedValue) {
        info.push(`${fieldName} alphanumeric format detected and standardized: '${stringValue}' -> '${standardizedValue}'`);
      }
    }
  }

  // Step 3: Log any cleaning that occurred
  if (stringValue !== standardizedValue) {
    info.push(`${fieldName} cleaned and standardized: '${stringValue}' -> '${standardizedValue}'`);
  }

  return { value: standardizedValue, errors, warnings, info };
};
