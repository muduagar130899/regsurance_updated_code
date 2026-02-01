import { MAPPING_DICTIONARY, PROCESSING_REGEX, SPECIAL_EMPTY_VALUES, EMPTY_VALUE_CONFIG } from 'helpers';

export const processComponentColour = (rawValue: any, fieldName: string = 'Component Colour'): { value: string; errors: string[]; warnings: string[]; info: string[] } => {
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

  // Step 1: Apply regex cleaning (remove special characters, keep alphanumeric and spaces)
  const cleanedValue = stringValue.replace(PROCESSING_REGEX.component_colour.pattern, PROCESSING_REGEX.component_colour.replacement).trim();

  if (cleanedValue === '') {
    errors.push(`${fieldName} contains no valid characters after cleaning`);
    return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
  }

  // Step 2: Convert to lowercase for dictionary lookup
  const lowercaseValue = cleanedValue.toLowerCase();

  // Step 3: Check dictionary mapping first
  if (lowercaseValue in MAPPING_DICTIONARY.component_colour) {
    const mappedValue = MAPPING_DICTIONARY.component_colour[lowercaseValue as keyof typeof MAPPING_DICTIONARY.component_colour];
    return {
      value: mappedValue,
      errors,
      warnings: [],
      info: [`${fieldName} normalized using dictionary: '${stringValue}' -> '${mappedValue}'`]
    };
  }

  // Step 4: Apply logic-based categorization for descriptive text
  let categorizedValue = '';

  // Check for light/white/pale patterns
  if (lowercaseValue.includes('white') || 
      lowercaseValue.includes('pale') || 
      lowercaseValue.includes('light') ||
      lowercaseValue.includes('pale plastic')) {
    categorizedValue = 'Light Coloured';
    info.push(`${fieldName} categorized as light based on keywords: '${stringValue}' -> '${categorizedValue}'`);
  }
  // Check for dark/black patterns
  else if (lowercaseValue.includes('dark') || 
           lowercaseValue.includes('black') || 
           lowercaseValue.includes('carbon') ||
           lowercaseValue.includes('blk')) {
    categorizedValue = 'Dark coloured';
    info.push(`${fieldName} categorized as dark based on keywords: '${stringValue}' -> '${categorizedValue}'`);
  }
  // Check for clear/transparent patterns
  else if (lowercaseValue.includes('clear') || 
           lowercaseValue.includes('transparent') ||
           lowercaseValue.includes('no color')) {
    categorizedValue = 'Clear/Transparent';
    info.push(`${fieldName} categorized as clear/transparent based on keywords: '${stringValue}' -> '${categorizedValue}'`);
  }
  // Default logic: if it mentions "any other colour than white or pale" or similar descriptive text
  else if (lowercaseValue.includes('any other') || 
           lowercaseValue.includes('other colour') ||
           lowercaseValue.includes('other color') ||
           lowercaseValue.includes('than white') ||
           lowercaseValue.includes('than pale')) {
    categorizedValue = 'Dark coloured';
    info.push(`${fieldName} categorized as dark based on descriptive text: '${stringValue}' -> '${categorizedValue}'`);
  }
  // If no patterns match, return the cleaned value with proper capitalization
  else {
    // Check if it's PascalCase (starts with uppercase, has mixed case)
    const isPascalCase = /^[A-Z][a-z]*[A-Z]/.test(cleanedValue);
    
    if (isPascalCase) {
      // Convert PascalCase to spaced format: "OddColour" -> "Odd Colour"
      categorizedValue = cleanedValue
        .replace(/([A-Z])/g, ' $1') // Add space before each capital letter
        .trim() // Remove leading space
        .split(' ')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(' ');
      
      // Only log if there's an actual change
      if (stringValue !== categorizedValue) {
        info.push(`${fieldName} PascalCase converted to spaced format: '${stringValue}' -> '${categorizedValue}'`);
      }
    } else {
      // Regular capitalization for non-PascalCase
      categorizedValue = cleanedValue.charAt(0).toUpperCase() + cleanedValue.slice(1).toLowerCase();
      
      // Only log if there's an actual change
      if (stringValue !== categorizedValue) {
        info.push(`${fieldName} kept as-is with capitalization: '${stringValue}' -> '${categorizedValue}'`);
      }
    }
  }

  // Log cleaning steps
  if (stringValue !== cleanedValue) {
    info.push(`Special characters removed from ${fieldName}: '${stringValue}' -> '${cleanedValue}'`);
  }

  return { value: categorizedValue, errors, warnings, info };
};
