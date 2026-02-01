import { MAPPING_DICTIONARY, PROCESSING_REGEX, SPECIAL_EMPTY_VALUES, EMPTY_VALUE_CONFIG } from 'helpers';

export const processRecyclabilityGrade = (rawValue: any, fieldName: string = 'Recyclability Performance Grade'): { value: string; errors: string[]; warnings: string[]; info: string[] } => {
  const errors: string[] = [];
  const warnings: string[] = [];
  const info: string[] = [];

  if (rawValue === undefined || rawValue === null || rawValue === '') {
    // For this field, empty maps to empty string
    info.push(`${fieldName} replaced: '${rawValue}' -> ''`);
    return { value: '', errors, warnings, info };
  }

  const stringValue = String(rawValue).trim();
  if (stringValue === '') {
    info.push(`${fieldName} replaced: '${rawValue}' -> ''`);
    return { value: '', errors, warnings, info };
  }

  if (SPECIAL_EMPTY_VALUES.includes(stringValue.toLowerCase())) {
    info.push(`${fieldName} treated as empty for special value: '${stringValue}'`);
    return { value: '', errors, warnings, info };
  }

  // Clean string: remove quotes and symbols not in allowed set
  const cleaned = stringValue.replace(PROCESSING_REGEX.recyclability_grade.pattern, PROCESSING_REGEX.recyclability_grade.replacement).trim();
  const lowercaseValue = cleaned.toLowerCase();

  if (lowercaseValue in MAPPING_DICTIONARY.recyclability_grade) {
    const mapped = MAPPING_DICTIONARY.recyclability_grade[lowercaseValue as keyof typeof MAPPING_DICTIONARY.recyclability_grade];
    if (stringValue !== mapped) {
      return { value: mapped, errors, warnings, info: [`${fieldName} normalized using dictionary: '${stringValue}' -> '${mapped}'`] };
    }
    return { value: mapped, errors, warnings, info };
  }

  // Default: return cleaned with capitalization for alpha words; keep symbols like +, ()
  const capitalized = cleaned.length === 0 ? '' : cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  if (stringValue !== capitalized) {
    info.push(`${fieldName} cleaned: '${stringValue}' -> '${capitalized}'`);
  }
  return { value: capitalized, errors, warnings, info };
};
