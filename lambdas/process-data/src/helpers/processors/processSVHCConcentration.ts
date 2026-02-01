import { PROCESSING_REGEX, SPECIAL_EMPTY_VALUES, EMPTY_VALUE_CONFIG } from 'helpers';

export const processSVHCConcentration = (rawValue: any, fieldName: string = 'SVHC Concentration (% w/w)'): { value: string; errors: string[]; warnings: string[]; info: string[] } => {
  const errors: string[] = [];
  const warnings: string[] = [];
  const info: string[] = [];

  // Handle all empty/null cases first
  if (rawValue === undefined || rawValue === null || rawValue === '') {
    errors.push(`${fieldName} is empty, defaulting to -> '0'`);
    return { value: '0', errors, warnings, info };
  }

  let stringValue = String(rawValue).trim();
  const originalInput = stringValue;

  // Treat special empty values as 0
  if (SPECIAL_EMPTY_VALUES.includes(stringValue.toLowerCase())) {
    errors.push(`${fieldName} treated as 0 for special value: '${stringValue}'`);
    return { value: '0', errors, warnings, info };
  }

  // Normalize decimal comma to dot
  if (stringValue.includes(',')) {
    const before = stringValue;
    stringValue = stringValue.replace(/,/g, '.');
    info.push(`${fieldName} decimal comma replaced: '${before}' -> '${stringValue}'`);
  }

  // Remove leading comparators like < or >
  if (/^[<>]=?\s*/.test(stringValue)) {
    const before = stringValue;
    stringValue = stringValue.replace(/^[<>]=?\s*/, '');
    info.push(`${fieldName} comparator removed: '${before}' -> '${stringValue}'`);
  }

  // Remove percentage symbol if present
  if (/%/.test(stringValue)) {
    const before = stringValue;
    stringValue = stringValue.replace(/%/g, '');
    info.push(`${fieldName} percentage symbol removed: '${before}' -> '${stringValue}'`);
  }

  // Extract numeric token (digits and one dot)
  const numericOnly = stringValue.replace(PROCESSING_REGEX.svhc_concentration_pct.pattern, PROCESSING_REGEX.svhc_concentration_pct.replacement);

  if (numericOnly === '' || numericOnly === '.') {
    errors.push(`${fieldName} contains no valid numeric characters`);
    return { value: '0', errors, warnings, info };
  }

  // Parse float
  const parsed = parseFloat(numericOnly);
  if (isNaN(parsed)) {
    errors.push(`Invalid numeric value for ${fieldName}: '${originalInput}'`);
    return { value: '0', errors, warnings, info };
  }

  // Ensure non-negative
  const finalValue = parsed < 0 ? 0 : parsed;
  if (parsed < 0) {
    warnings.push(`${fieldName} was negative, converted to 0`);
  }

  // Stringify
  const valueStr = Number.isInteger(finalValue) ? String(finalValue) : String(finalValue);
  return { value: valueStr, errors, warnings, info };
};
