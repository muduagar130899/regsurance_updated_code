import { MAPPING_DICTIONARY, PROCESSING_REGEX, SPECIAL_EMPTY_VALUES, EMPTY_VALUE_CONFIG } from 'helpers';
import nspell from 'nspell';
import { get as levenshtein } from 'fast-levenshtein';

export const processComponentCount = async (rawValue: any, fieldName: string = 'Component count'): Promise<{ value: string; errors: string[]; warnings: string[]; info: string[] }> => {
  const errors: string[] = [];
  const warnings: string[] = [];
  const info: string[] = [];


  // Handle all empty/null cases first
  if (rawValue === undefined || rawValue === null || rawValue === '' || rawValue === '""' || rawValue === "''") {
    errors.push(EMPTY_VALUE_CONFIG.MESSAGES.EMPTY(fieldName));
    return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
  }

  const stringValue = String(rawValue).trim();
  
  // Check if trimmed value is empty or just quotes
  if (stringValue === '' || stringValue === '""' || stringValue === "''") {
    errors.push(EMPTY_VALUE_CONFIG.MESSAGES.EMPTY_AFTER_TRIMMING(fieldName));
    return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
  }

  // Step 1: Handle special values that should be treated as empty
  if (SPECIAL_EMPTY_VALUES.includes(stringValue.toLowerCase())) {
    errors.push(EMPTY_VALUE_CONFIG.MESSAGES.SPECIAL_VALUE(fieldName, stringValue));
    return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
  }

  // Step 2: Check dictionary mapping first (with spell correction for typos)
  const lowercaseValue = stringValue.toLowerCase();
  
  // First try direct dictionary lookup
  if (lowercaseValue in MAPPING_DICTIONARY.component_count) {
    const mappedValue = MAPPING_DICTIONARY.component_count[lowercaseValue as keyof typeof MAPPING_DICTIONARY.component_count];
    return {
      value: mappedValue,
      errors,
      warnings: [],
      info: [`Component count normalized using dictionary: '${stringValue}' -> '${mappedValue}'`]
    };
  }

  // If not found, try spell correction for common number word typos
  let correctedValue = lowercaseValue;
  try {
    // Load dictionary asynchronously
    const dictionary = await new Promise((resolve, reject) => {
      require('dictionary-en-us')((err: any, dict: any) => {
        if (err) reject(err);
        else resolve(dict);
      });
    });
    
    const spell = nspell(dictionary);
    
    // Only attempt spell correction for words that look like number words
    if (/^[a-z]{3,6}$/i.test(lowercaseValue)) {
      if (!spell.correct(lowercaseValue)) {
        const suggestions = spell.suggest(lowercaseValue);
        
        if (suggestions.length > 0) {
          // Find the best match using levenshtein distance
          let bestMatch = suggestions[0];
          let bestDistance = levenshtein(lowercaseValue, suggestions[0]);
          
          for (const suggestion of suggestions.slice(1)) {
            const distance = levenshtein(lowercaseValue, suggestion);
            if (distance < bestDistance) {
              bestMatch = suggestion;
              bestDistance = distance;
            }
          }
          
          // Only use suggestion if it's reasonably close (distance <= 2) and in our dictionary
          if (bestDistance <= 2 && bestMatch in MAPPING_DICTIONARY.component_count) {
            correctedValue = bestMatch;
            info.push(`Spell correction applied: '${stringValue}' -> '${correctedValue}'`);
          }
        }
      }
    }
  } catch (error) {
    // If spell checking fails, continue with original value
    info.push(`Spell checking skipped for component count: '${stringValue}'`);
  }

  // Check dictionary again with corrected value
  if (correctedValue in MAPPING_DICTIONARY.component_count) {
    const mappedValue = MAPPING_DICTIONARY.component_count[correctedValue as keyof typeof MAPPING_DICTIONARY.component_count];
    return {
      value: mappedValue,
      errors,
      warnings: [],
      info: [`Component count normalized using dictionary: '${stringValue}' -> '${mappedValue}'`]
    };
  }

  // Step 3: Extract numeric value using regex (keep only digits and decimal point)
  const numericValue = stringValue.replace(PROCESSING_REGEX.component_count.pattern, PROCESSING_REGEX.component_count.replacement);

  if (numericValue === '' || numericValue === '.') {
    errors.push('Component count contains no valid numeric characters');
    return { value: '0', errors, warnings, info };
  }

  // Step 4: Convert to number and apply floor/ceiling logic
  let finalNumber: number;
  try {
    const parsedNumber = parseFloat(numericValue);
    
    if (isNaN(parsedNumber)) {
      errors.push('Component count could not be parsed as a number');
      return { value: '0', errors, warnings, info };
    }

    // Apply floor/ceiling logic
    const decimalPart = parsedNumber % 1;
    if (decimalPart < 0.5) {
      finalNumber = Math.floor(parsedNumber);
      info.push(`Component count floored: ${parsedNumber} -> ${finalNumber}`);
    } else {
      finalNumber = Math.ceil(parsedNumber);
      info.push(`Component count ceiled: ${parsedNumber} -> ${finalNumber}`);
    }

    // Ensure non-negative
    if (finalNumber < 0) {
      finalNumber = 0;
      warnings.push('Component count was negative, set to 0');
    }

  } catch (error) {
    errors.push(`Error processing component count: ${error instanceof Error ? error.message : 'Unknown error'}`);
    return { value: '0', errors, warnings, info };
  }

  // Step 5: Log processing steps
  if (stringValue !== numericValue) {
    info.push(`Non-numeric characters removed from component count: '${stringValue}' -> '${numericValue}'`);
  }

  return { value: finalNumber.toString(), errors, warnings, info };
};
