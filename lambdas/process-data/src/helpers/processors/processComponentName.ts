import { MAPPING_DICTIONARY, PROCESSING_REGEX, SPECIAL_EMPTY_VALUES, EMPTY_VALUE_CONFIG } from 'helpers';
import nspell from 'nspell';
import { get as levenshtein } from 'fast-levenshtein';

export const processComponentName = async (rawValue: any, fieldName: string = 'Component name'): Promise<{ value: string; errors: string[]; warnings: string[]; info: string[] }> => {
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
  const lowercaseValue = stringValue.toLowerCase();

  // Step 1: Check dictionary mapping first (convert to lowercase for comparison)
  if (lowercaseValue in MAPPING_DICTIONARY.component_name) {
    const mappedValue = MAPPING_DICTIONARY.component_name[lowercaseValue as keyof typeof MAPPING_DICTIONARY.component_name];
    return {
      value: mappedValue,
      errors,
      warnings: [],
      info: [`Component name normalized using dictionary: '${stringValue}' -> '${mappedValue}'`]
    };
  }

  // Step 2: Apply regex cleaning (alphabets only, first character capitalized)
  const cleanedValue = stringValue.replace(PROCESSING_REGEX.component_name.pattern, PROCESSING_REGEX.component_name.replacement);

  if (cleanedValue === '') {
    errors.push('Component name contains no valid alphabetic characters');
    return { value: '', errors, warnings, info };
  }

  // Step 3: Capitalize first character
  const capitalizedValue = cleanedValue.charAt(0).toUpperCase() + cleanedValue.slice(1).toLowerCase();

  // Step 4: Check if cleaned value exists in dictionary (convert to lowercase for comparison)
  const lowercaseCleanedValue = capitalizedValue.toLowerCase();
  if (lowercaseCleanedValue in MAPPING_DICTIONARY.component_name) {
    const mappedValue = MAPPING_DICTIONARY.component_name[lowercaseCleanedValue as keyof typeof MAPPING_DICTIONARY.component_name];
    return {
      value: mappedValue,
      errors,
      warnings: [],
      info: [
        `Component name cleaned and normalized: '${stringValue}' -> '${capitalizedValue}' -> '${mappedValue}'`
      ]
    };
  }

  // Step 5: Spell correction with nspell and levenshtein (only if needed)
  let finalValue = capitalizedValue;
  
  // Only run spell checking if the value looks like it might need correction
  // (short words, likely abbreviations, or common misspellings)
  const shouldSpellCheck = capitalizedValue.length <= 6 || /^[a-z]{2,6}$/i.test(capitalizedValue);
  
  if (shouldSpellCheck) {
    try {
      // Load dictionary asynchronously
      const dictionary = await new Promise((resolve, reject) => {
        require('dictionary-en-us')((err: any, dict: any) => {
          if (err) reject(err);
          else resolve(dict);
        });
      });
      
      const spell = nspell(dictionary);
      
      // Check if the word is spelled correctly
      if (!spell.correct(capitalizedValue)) {
        // Get suggestions
        const suggestions = spell.suggest(capitalizedValue);
        
        if (suggestions.length > 0) {
          // Find the best match using levenshtein distance
          let bestMatch = suggestions[0];
          let bestDistance = levenshtein(capitalizedValue, suggestions[0]);
          
          for (const suggestion of suggestions.slice(1)) {
            const distance = levenshtein(capitalizedValue, suggestion);
            if (distance < bestDistance) {
              bestMatch = suggestion;
              bestDistance = distance;
            }
          }
          
          // Only use suggestion if it's reasonably close (distance <= 2)
          if (bestDistance <= 2) {
            finalValue = bestMatch;
            info.push(`Spell correction applied: '${capitalizedValue}' -> '${finalValue}'`);
          } else {
            // Don't log warnings for spell checking failures, just keep original
            info.push(`Component name kept as-is: '${capitalizedValue}' (no close spelling match)`);
          }
        } else {
          info.push(`Component name kept as-is: '${capitalizedValue}' (no spelling suggestions)`);
        }
      }
    } catch (error) {
      // Don't log spell checking errors, just keep the original value
      info.push(`Component name kept as-is: '${capitalizedValue}' (spell checking skipped)`);
    }
  }

  // Log processing steps only when there's an actual change
  if (stringValue !== cleanedValue) {
    info.push(`Non-alphabetic characters removed from component name: '${stringValue}' -> '${cleanedValue}'`);
  }

  if (cleanedValue !== capitalizedValue) {
    info.push(`Component name capitalized: '${cleanedValue}' -> '${capitalizedValue}'`);
  }

  return { value: finalValue, errors, warnings, info };
};
