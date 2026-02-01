import { MAPPING_DICTIONARY, PROCESSING_REGEX, SPECIAL_EMPTY_VALUES, EMPTY_VALUE_CONFIG } from 'helpers';

export const processDataFlag = (rawValue: any, fieldName: string = 'Data Flag'): { value: string; errors: string[]; warnings: string[]; info: string[] } => {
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

  // Step 1: Apply regex cleaning to keep alphanumeric characters, spaces, and special characters like !
  const cleanedValue = stringValue.replace(PROCESSING_REGEX.data_flag.pattern, PROCESSING_REGEX.data_flag.replacement);

  if (cleanedValue === '') {
    errors.push(`${fieldName} contains no valid characters, defaulting to -> '-'`);
    return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
  }

  // Step 2: Normalize the value (trim and convert to lowercase for dictionary lookup)
  const normalizedValue = cleanedValue.trim().toLowerCase();

  // Step 3: Check dictionary mapping
  if (normalizedValue in MAPPING_DICTIONARY.data_flag) {
    const mappedValue = MAPPING_DICTIONARY.data_flag[normalizedValue as keyof typeof MAPPING_DICTIONARY.data_flag];
    info.push(`${fieldName} mapped via dictionary: '${stringValue}' -> '${mappedValue}'`);
    return { value: mappedValue, errors, warnings, info };
  }

  // Step 4: If no dictionary mapping found, check if it's a valid data flag value
  const validDataFlags = ['0', '1', 'OK', 'REVIEW'];
  const upperCaseValue = normalizedValue.toUpperCase();
  
  if (validDataFlags.includes(upperCaseValue)) {
    // Only log if there's an actual change
    if (stringValue !== upperCaseValue) {
      info.push(`${fieldName} kept as-is: '${stringValue}' -> '${upperCaseValue}'`);
    }
    return { value: upperCaseValue, errors, warnings, info };
  }

  // Step 5: If not a valid data flag, treat as REVIEW (error condition)
  warnings.push(`${fieldName} unknown value '${stringValue}' treated as REVIEW`);
  return { value: 'REVIEW', errors, warnings, info };
};
