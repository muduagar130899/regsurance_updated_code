import { MAPPING_DICTIONARY, PROCESSING_REGEX, SPECIAL_EMPTY_VALUES, EMPTY_VALUE_CONFIG } from 'helpers';

export const processReusablePackaging = (rawValue: any, fieldName: string = 'Reusable Packaging?'): { value: string; errors: string[]; warnings: string[]; info: string[] } => {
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

  const cleaned = stringValue.replace(PROCESSING_REGEX.is_reusable.pattern, PROCESSING_REGEX.is_reusable.replacement).trim();
  const lowercaseValue = cleaned.toLowerCase();

  if (lowercaseValue in MAPPING_DICTIONARY.is_reusable) {
    const mapped = MAPPING_DICTIONARY.is_reusable[lowercaseValue as keyof typeof MAPPING_DICTIONARY.is_reusable];
    if (stringValue !== mapped) {
      return { value: mapped, errors, warnings, info: [`${fieldName} normalized using dictionary: '${stringValue}' -> '${mapped}'`] };
    }
    return { value: mapped, errors, warnings, info };
  }

  const capitalized = cleaned.length === 0 ? '' : cleaned.charAt(0).toUpperCase() + cleaned.slice(1).toLowerCase();
  if (stringValue !== capitalized) {
    info.push(`${fieldName} cleaned: '${stringValue}' -> '${capitalized}'`);
  }
  return { value: capitalized, errors, warnings, info };
};
