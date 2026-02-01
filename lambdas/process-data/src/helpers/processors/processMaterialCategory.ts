import { MAPPING_DICTIONARY, PROCESSING_REGEX, SPECIAL_EMPTY_VALUES, EMPTY_VALUE_CONFIG } from 'helpers';
import nspell from 'nspell';
import { get as levenshtein } from 'fast-levenshtein';

export const processMaterialCategory = async (
  rawValue: any,
  fieldName: string = 'Material category',
  opts?: { 
    materialSubtype?: string;
    rowData?: any;
    structuredMapping?: any;
  }
): Promise<{ value: string; errors: string[]; warnings: string[]; info: string[] }> => {
  const errors: string[] = [];
  const warnings: string[] = [];
  const info: string[] = [];

  // Cross-field logic: if category is empty but subtype has hyphenated value
  // Extract first part from subtype as category
  const isCategoryEmpty = 
    rawValue === undefined || 
    rawValue === null || 
    rawValue === '' || 
    rawValue === '-' ||
    SPECIAL_EMPTY_VALUES.includes(String(rawValue).toLowerCase());

  if (isCategoryEmpty && opts?.materialSubtype) {
    const subtypeString = String(opts.materialSubtype || '').trim();
    const hasHyphenatedSubtype = subtypeString.includes('-') && subtypeString.length > 0;

    if (hasHyphenatedSubtype) {
      // Extract first part before hyphen as category
      const firstPart = subtypeString.split('-')[0].trim();

      if (firstPart.length > 0) {
        // Capitalize the first part
        const capitalizedCategory = firstPart.charAt(0).toUpperCase() + firstPart.slice(1).toLowerCase();

        return {
          value: capitalizedCategory,
          errors: [],
          warnings: [],
          info: [`${fieldName} extracted from Material Subtype: '${subtypeString}' -> '${capitalizedCategory}'`]
        };
      }
    }
  }

  // If cross-field logic didn't apply, proceed with normal processing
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

  // Step 1: Handle hyphen-separated composites
  // If category has hyphen and subtype is blank, split it (category = first part, subtype = second part)
  if (stringValue.includes('-')) {
    const original = stringValue;
    
    // Check if subtype is blank/empty
    const isSubtypeBlank = !opts?.materialSubtype || 
      (typeof opts.materialSubtype === 'string' && opts.materialSubtype.trim() === '') ||
      opts.materialSubtype === '-' ||
      SPECIAL_EMPTY_VALUES.includes(String(opts.materialSubtype).toLowerCase());
    
    // Also check rowData if available
    let rawSubtypeValue: any = undefined;
    if (isSubtypeBlank && opts?.rowData && opts?.structuredMapping) {
      const subtypeMapping = Object.entries(opts.structuredMapping).find(
        ([fieldName]) => fieldName === 'material_subtype'
      );
      if (subtypeMapping) {
        const subtypeMappingValue = subtypeMapping[1] as any;
        const subtypeColumnName = subtypeMappingValue.original || subtypeMappingValue.refined;
        rawSubtypeValue = opts.rowData[subtypeColumnName];
        if (rawSubtypeValue === undefined || rawSubtypeValue === null || 
            (typeof rawSubtypeValue === 'string' && rawSubtypeValue.trim() === '')) {
          // Subtype is blank, split category
          const parts = original.split('-').map(p => p.trim()).filter(p => p.length > 0);
          if (parts.length >= 2) {
            const firstPart = parts[0].charAt(0).toUpperCase() + parts[0].slice(1).toLowerCase();
            const firstPartLower = firstPart.toLowerCase();
            
            // Try dictionary mapping on first part
            if (firstPartLower in MAPPING_DICTIONARY.material_category) {
              const mapped = MAPPING_DICTIONARY.material_category[firstPartLower as keyof typeof MAPPING_DICTIONARY.material_category];
              return {
                value: mapped,
                errors,
                warnings: [],
                info: [`${fieldName} split from composite (subtype blank): '${original}' -> '${mapped}' (subtype will be set to '${parts.slice(1).join('-')}')`]
              };
            }
            
            return {
              value: firstPart,
              errors,
              warnings: [],
              info: [`${fieldName} split from composite (subtype blank): '${original}' -> '${firstPart}' (subtype will be set to '${parts.slice(1).join('-')}')`]
            };
          }
        }
      }
    }
    
    // If subtype is not blank or splitting didn't apply, use existing logic
    // Split on hyphen(s), trim, strip non-letters per token, drop empties
    const tokens = original
      .split(/-+/)
      .map(t => t.trim())
      .map(t => t.replace(/[^a-zA-Z]/g, ''))
      .filter(t => t.length > 0);

    if (tokens.length > 0) {
      // Deduplicate consecutive identical tokens case-insensitively
      const dedup: string[] = [];
      for (const t of tokens) {
        if (dedup.length === 0 || dedup[dedup.length - 1].toLowerCase() !== t.toLowerCase()) {
          dedup.push(t);
        }
      }

      // Choose base material as the first token; capitalize
      const base = dedup[0].charAt(0).toUpperCase() + dedup[0].slice(1).toLowerCase();

      // Try direct dictionary mapping on base (lowercased)
      const baseLower = base.toLowerCase();
      if (baseLower in MAPPING_DICTIONARY.material_category) {
        const mapped = MAPPING_DICTIONARY.material_category[baseLower as keyof typeof MAPPING_DICTIONARY.material_category];
        return {
          value: mapped,
          errors,
          warnings: [],
          info: [`${fieldName} composite reduced to base material: '${original}' -> '${base}' -> '${mapped}'`]
        };
      }

      return {
        value: base,
        errors,
        warnings: [],
        info: [`${fieldName} composite reduced to base material: '${original}' -> '${base}'`]
      };
    }
  }

  // Step 1: Apply regex cleaning (remove numbers and spaces, keep only alphabetic characters)
  const cleanedValue = stringValue.replace(PROCESSING_REGEX.material_category.pattern, PROCESSING_REGEX.material_category.replacement);

  if (cleanedValue === '') {
    errors.push(`${fieldName} contains no valid alphabetic characters`);
    return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
  }

  // Step 2: Handle PascalCase and capitalization
  let capitalizedValue = '';
  
  // Check if it's PascalCase (starts with uppercase, has mixed case)
  const isPascalCase = /^[A-Z][a-z]*[A-Z]/.test(cleanedValue);
  
  if (isPascalCase) {
    // Convert PascalCase to spaced format: "CorruptedMaterial" -> "Corrupted Material"
    capitalizedValue = cleanedValue
      .replace(/([A-Z])/g, ' $1') // Add space before each capital letter
      .trim() // Remove leading space
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
  } else {
    // Regular capitalization for non-PascalCase
    capitalizedValue = cleanedValue.charAt(0).toUpperCase() + cleanedValue.slice(1).toLowerCase();
  }

  // Step 3: Check dictionary with cleaned value (includes wildcard replacements)
  const lowercaseCleanedValue = capitalizedValue.toLowerCase();
  if (lowercaseCleanedValue in MAPPING_DICTIONARY.material_category) {
    const mappedValue = MAPPING_DICTIONARY.material_category[lowercaseCleanedValue as keyof typeof MAPPING_DICTIONARY.material_category];
    
    // Check if this is a wildcard replacement (custom mapping) - centralized keys
    const wildcardKeys = Object.keys(MAPPING_DICTIONARY.material_category).map(k => k.toLowerCase());
    const isWildcard = wildcardKeys.includes(lowercaseCleanedValue);
    const message = isWildcard 
      ? `${fieldName} wildcard replacement: '${stringValue}' -> '${capitalizedValue}' -> '${mappedValue}'`
      : `${fieldName} cleaned and normalized: '${stringValue}' -> '${capitalizedValue}' -> '${mappedValue}'`;
    
    return {
      value: mappedValue,
      errors,
      warnings: [],
      info: [message]
    };
  }

  // Step 5: Heavy spell correction with nspell and levenshtein
  let finalValue = capitalizedValue;
  
  try {
    // Load dictionary asynchronously
    const dictionary = await new Promise<any>((resolve, reject) => {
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
        
        // Only use suggestion if it's reasonably close (distance <= 3 for material categories)
        if (bestDistance <= 3) {
          // Check if the suggestion exists in our dictionary
          const suggestionLower = bestMatch.toLowerCase();
          if (suggestionLower in MAPPING_DICTIONARY.material_category) {
            const mappedValue = MAPPING_DICTIONARY.material_category[suggestionLower as keyof typeof MAPPING_DICTIONARY.material_category];
            return {
              value: mappedValue,
              errors,
              warnings: [],
              info: [`${fieldName} spell correction applied: '${stringValue}' -> '${bestMatch}' -> '${mappedValue}'`]
            };
          } else {
            // Use the spell-corrected value even if not in dictionary
            finalValue = bestMatch.charAt(0).toUpperCase() + bestMatch.slice(1).toLowerCase();
            info.push(`${fieldName} spell correction applied: '${capitalizedValue}' -> '${finalValue}'`);
          }
        } else {
          warnings.push(`No close spelling match found for ${fieldName}: '${capitalizedValue}'`);
        }
      } else {
        warnings.push(`No spelling suggestions found for ${fieldName}: '${capitalizedValue}'`);
      }
    }
  } catch (error) {
    warnings.push(`Spell checking failed for ${fieldName}: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }

  // Step 6: Log processing steps
  if (stringValue !== cleanedValue) {
    info.push(`Numbers and spaces removed from ${fieldName}: '${stringValue}' -> '${cleanedValue}'`);
  }

  if (cleanedValue !== capitalizedValue) {
    info.push(`${fieldName} capitalized: '${cleanedValue}' -> '${capitalizedValue}'`);
  }

  return { value: finalValue, errors, warnings, info };
};
