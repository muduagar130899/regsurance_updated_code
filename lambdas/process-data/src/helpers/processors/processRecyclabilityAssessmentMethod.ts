import { PROCESSING_REGEX, SPECIAL_EMPTY_VALUES, EMPTY_VALUE_CONFIG } from 'helpers';

export const processRecyclabilityAssessmentMethod = (rawValue: any, fieldName: string = 'Recyclability Assessment Method'): { value: string; errors: string[]; warnings: string[]; info: string[] } => {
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

  // Step 1: Apply regex cleaning - keep alphanumeric and allowed special characters: , - . : ; /
  const cleanedValue = stringValue.replace(PROCESSING_REGEX.recyclability_assessment_method.pattern, PROCESSING_REGEX.recyclability_assessment_method.replacement);

  if (cleanedValue === '') {
    errors.push(`${fieldName} contains no valid characters after cleaning`);
    return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
  }

  // Step 2: Normalize whitespace (replace multiple spaces with single space)
  const normalizedValue = cleanedValue.replace(/\s+/g, ' ').trim();

  // Step 3: Log processing steps only when there's an actual change
  if (stringValue !== normalizedValue) {
    info.push(`${fieldName} cleaned and normalized: '${stringValue}' -> '${normalizedValue}'`);
  }

  return { value: normalizedValue, errors, warnings, info };
};
