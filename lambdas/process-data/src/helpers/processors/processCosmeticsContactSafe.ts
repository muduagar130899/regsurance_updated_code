import { MAPPING_DICTIONARY, PROCESSING_REGEX, SPECIAL_EMPTY_VALUES, EMPTY_VALUE_CONFIG } from 'helpers';

export const processCosmeticsContactSafe = (rawValue: any, fieldName: string = 'Cosmetics Contact Safe?'): { value: string; errors: string[]; warnings: string[]; info: string[] } => {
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

  // Reg 1223/2009 detection (case-insensitive), tolerate spaces
  const regPattern = /reg\s*1223\s*\/\s*2009/i;
  if (regPattern.test(stringValue)) {
    return { value: 'Yes', errors, warnings: [], info: [`${fieldName} regulation detected (Reg 1223/2009): '${stringValue}' -> 'Yes'`] };
  }

  const cleaned = stringValue.replace(PROCESSING_REGEX.cosmetics_contact_safe.pattern, PROCESSING_REGEX.cosmetics_contact_safe.replacement).trim();
  const lowercaseValue = cleaned.toLowerCase();

  if (lowercaseValue in MAPPING_DICTIONARY.cosmetics_contact_safe) {
    const mapped = MAPPING_DICTIONARY.cosmetics_contact_safe[lowercaseValue as keyof typeof MAPPING_DICTIONARY.cosmetics_contact_safe];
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
