import { MAPPING_DICTIONARY, PROCESSING_REGEX, SPECIAL_EMPTY_VALUES, EMPTY_VALUE_CONFIG, WILDCARD_KEYS } from 'helpers';
import nspell from 'nspell';
import { get as levenshtein } from 'fast-levenshtein';

/**
 * Valid material subtype abbreviations that should not be spell-corrected
 */
const VALID_ABBREVIATIONS = new Set([
  'PE-HD', 'PE-LD', 'PE-LLD', 'PE-HMW', 'PE-UHMW',
  'PP', 'PP-H', 'PP-R', 'PP-C',
  'PET', 'PETE', 'PETG',
  'PVC', 'PVC-U', 'PVC-P',
  'PS', 'PS-HI', 'PS-GP',
  'ABS', 'PA', 'PC', 'PU', 'PMMA', 'PTFE', 'EVA', 'PSU', 'PEI', 'PPS', 'PBT', 'PLA', 'PBAT', 'PHB', 'PCL'
]);

export const processMaterialSubtype = async (
  rawValue: any,
  fieldName: string = 'Material Subtype',
  opts?: {
    materialCategory?: string;
    processedRow?: any;
    rowData?: any;
    structuredMapping?: any;
  }
): Promise<{ value: string; errors: string[]; warnings: string[]; info: string[] }> => {
  const errors: string[] = [];
  const warnings: string[] = [];
  const info: string[] = [];

  // Cross-field logic: Get processed material category if available
  let processedCategory: string | undefined;
  if (opts?.materialCategory) {
    processedCategory = opts.materialCategory;
  } else if (opts?.processedRow?.material_category) {
    processedCategory = opts.processedRow.material_category;
  } else if (opts?.rowData && opts?.structuredMapping) {
    // Process category from rowData if needed
    const categoryMapping = Object.entries(opts.structuredMapping).find(
      ([fieldName]) => fieldName === 'material_category'
    );
    if (categoryMapping) {
      const categoryMappingValue = categoryMapping[1] as any;
      const categoryColumnName = categoryMappingValue.original || categoryMappingValue.refined;
      const rawCategoryValue = opts.rowData[categoryColumnName];
      if (rawCategoryValue !== undefined && rawCategoryValue !== null && rawCategoryValue !== '') {
        // Import and use processMaterialCategory
        const { processMaterialCategory } = await import('./processMaterialCategory');
        const categoryResult = await processMaterialCategory(rawCategoryValue, 'Material Category');
        processedCategory = categoryResult.value !== '-' ? categoryResult.value : undefined;
      }
    }
  }

  // Cross-field logic: If subtype is empty and category has hyphen (e.g., "Paper-Rigid")
  // Split category and use second part as subtype
  const isSubtypeEmpty = rawValue === undefined || rawValue === null || rawValue === '' || 
    (typeof rawValue === 'string' && rawValue.trim() === '');
  
  // Check original category value from rowData if available (before processing/splitting)
  let originalCategoryValue: string | undefined;
  if (opts?.rowData && opts?.structuredMapping) {
    const categoryMapping = Object.entries(opts.structuredMapping).find(
      ([fieldName]) => fieldName === 'material_category'
    );
    if (categoryMapping) {
      const categoryMappingValue = categoryMapping[1] as any;
      const categoryColumnName = categoryMappingValue.original || categoryMappingValue.refined;
      originalCategoryValue = opts.rowData[categoryColumnName];
    }
  }
  
  // Use original category value if it has hyphen, otherwise use processed category
  const categoryToCheck = (originalCategoryValue && originalCategoryValue.includes('-')) 
    ? originalCategoryValue 
    : processedCategory;
  
  if (isSubtypeEmpty && categoryToCheck && categoryToCheck.includes('-')) {
    const parts = categoryToCheck.split('-').map(p => p.trim()).filter(p => p.length > 0);
    if (parts.length >= 2) {
      // Subtype becomes second part (and beyond if multiple hyphens)
      const subtypeValue = parts.slice(1).join('-');
      // Capitalize properly
      const capitalizedSubtype = subtypeValue.split('-').map(part => 
        part.charAt(0).toUpperCase() + part.slice(1).toLowerCase()
      ).join('-');
      return {
        value: capitalizedSubtype,
        errors: [],
        warnings: [],
        info: [`${fieldName} extracted from Material Category: '${categoryToCheck}' -> '${capitalizedSubtype}'`]
      };
    }
  }

  // Cross-field logic: If subtype is empty and category is present (no hyphen)
  // Copy category to subtype
  if (isSubtypeEmpty && processedCategory && !processedCategory.includes('-')) {
    return {
      value: processedCategory,
      errors: [],
      warnings: [],
      info: [`${fieldName} copied from Material Category: '${processedCategory}'`]
    };
  }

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

  // Step 1: Apply regex cleaning (remove numbers and spaces, keep only alphabetic characters)
  const cleanedValue = stringValue.replace(PROCESSING_REGEX.material_subtype.pattern, PROCESSING_REGEX.material_subtype.replacement);

  if (cleanedValue === '') {
    errors.push(`${fieldName} contains no valid alphabetic characters`);
    return { value: EMPTY_VALUE_CONFIG.DEFAULT_VALUE, errors, warnings, info };
  }

  // Step 2: Capitalize first character of each hyphen-separated segment
  const segments = cleanedValue.split('-');

  // Preserve uppercase for abbreviations (short segments <= 3 chars like PE-HD, PET, PP) and use Title Case for regular words (Paper-Rigid, Glass-Flexible)  
  const isAbbreviation = segments.length > 0 && segments.every(segment => 
    segment.length > 0 && segment.length <= 3
  );

  const capitalizedValue = isAbbreviation
    ? cleanedValue.toUpperCase() // Convert to uppercase for abbreviations like PE-HD, PET, PP
    : segments
        .map(segment => segment ? (segment.charAt(0).toUpperCase() + segment.slice(1).toLowerCase()) : segment)
        .join('-');

  // Step 3: Check dictionary with cleaned value (includes wildcard replacements)
  const lowercaseCleanedValue = capitalizedValue.toLowerCase();
  if (lowercaseCleanedValue in MAPPING_DICTIONARY.material_subtype) {
    const mappedValue = MAPPING_DICTIONARY.material_subtype[lowercaseCleanedValue as keyof typeof MAPPING_DICTIONARY.material_subtype];
    
    // Check if this is a wildcard replacement using dictionary keys (kept in sync automatically)
    const wildcardKeys = Object.keys(MAPPING_DICTIONARY.material_subtype).map(k => k.toLowerCase());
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

  // Step 4: Skip spell correction for valid abbreviations (PE-HD, PE-LD, etc.)
  const isValidAbbreviation = VALID_ABBREVIATIONS.has(capitalizedValue.toUpperCase());
  
  let finalValue = capitalizedValue;
  
  // Only perform spell correction if it's not a valid abbreviation
  if (!isValidAbbreviation) {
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
          
          // Only use suggestion if it's reasonably close (distance <= 3 for material subtypes)
          if (bestDistance <= 3) {
            // Check if the suggestion exists in our dictionary
            const suggestionLower = bestMatch.toLowerCase();
            if (suggestionLower in MAPPING_DICTIONARY.material_subtype) {
              const mappedValue = MAPPING_DICTIONARY.material_subtype[suggestionLower as keyof typeof MAPPING_DICTIONARY.material_subtype];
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
  } else {
    // Ensure abbreviation is in correct case (uppercase)
    finalValue = capitalizedValue.toUpperCase();
    info.push(`${fieldName} recognized as valid abbreviation: '${stringValue}' -> '${finalValue}'`);
  }

  // Step 5: Log processing steps
  if (stringValue !== cleanedValue) {
    info.push(`Numbers and spaces removed from ${fieldName}: '${stringValue}' -> '${cleanedValue}'`);
  }

  if (cleanedValue !== capitalizedValue) {
    info.push(`${fieldName} capitalized: '${cleanedValue}' -> '${capitalizedValue}'`);
  }

  return { value: finalValue, errors, warnings, info };
};
