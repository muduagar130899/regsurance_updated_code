import { PROCESSING_REGEX, SPECIAL_EMPTY_VALUES, EMPTY_VALUE_CONFIG } from 'helpers';

export const processDataReviewer = (rawValue: any, fieldName: string = 'Data Reviewer'): { value: string; errors: string[]; warnings: string[]; info: string[] } => {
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

  // Step 1: Apply regex cleaning to remove special characters and numbers, keep only letters and spaces
  const cleanedValue = stringValue.replace(PROCESSING_REGEX.data_reviewer.pattern, PROCESSING_REGEX.data_reviewer.replacement);

  if (cleanedValue === '') {
    errors.push(`${fieldName} contains no valid alphabetic characters, defaulting to -> '-'`);
    return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
  }

  // Step 2: Clean up extra spaces (multiple spaces to single space)
  const normalizedValue = cleanedValue.replace(/\s+/g, ' ').trim();

  if (normalizedValue === '') {
    errors.push(`${fieldName} contains no valid alphabetic characters after cleaning, defaulting to -> '-'`);
    return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
  }

  // Step 3: Capitalize first letter of each word
  const capitalizedValue = normalizedValue
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');

  // Step 4: Log transformations
  if (stringValue !== cleanedValue) {
    info.push(`${fieldName} special characters and numbers removed: '${stringValue}' -> '${cleanedValue}'`);
  }

  if (cleanedValue !== normalizedValue) {
    info.push(`${fieldName} extra spaces cleaned: '${cleanedValue}' -> '${normalizedValue}'`);
  }

  if (normalizedValue !== capitalizedValue) {
    info.push(`${fieldName} name capitalized: '${normalizedValue}' -> '${capitalizedValue}'`);
  }

  if (stringValue !== capitalizedValue) {
    info.push(`${fieldName} cleaned and formatted: '${stringValue}' -> '${capitalizedValue}'`);
  }

  return { value: capitalizedValue, errors, warnings, info };
};
