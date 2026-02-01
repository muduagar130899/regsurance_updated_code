/**
 * Mapping Dictionary - Centralized dictionary for data normalization
 * This ensures consistent processing regardless of input format variations
 */

import { COUNTRY_MAPPINGS } from './countryMapper';
import { CHEMICAL_MAPPINGS } from './chemicalMapper';
import { MATERIAL_MAPPINGS } from './materialMapper';

/**
 * Global special values that should be treated as empty/null across all processors
 * These values indicate missing, not applicable, or invalid data
 * All values stored in lowercase for case-insensitive comparison
 */
export const SPECIAL_EMPTY_VALUES = [
  'n/a', 'na',                        // Not applicable
  '—', '.', '0',                     // Special characters and zero
  'null',                            // Null values
  'undefined',                       // Undefined values
  '', ' ', '   ',                    // Empty strings and whitespace
  'none',                            // None values
  'empty',                           // Empty values
  'blank',                           // Blank values
  'missing',                         // Missing values
  'unknown'                          // Unknown values
];

/**
 * Default values and messages for empty data processing
 * Centralized configuration for consistent behavior across all processors
 */
export const EMPTY_VALUE_CONFIG = {
  DEFAULT_VALUE: '-',
  MESSAGES: {
    EMPTY: (fieldName: string) => `${fieldName} is empty, defaulting to -> '-'`,
    EMPTY_AFTER_TRIMMING: (fieldName: string) => `${fieldName} is empty after trimming, defaulting to -> '-'`,
    SPECIAL_VALUE: (fieldName: string, value: string) => `${fieldName} treated as empty for special value: '${value}'`
  }
};

// Common wildcard keys (if any shared across fields). Keep minimal; prefer field-specific.
export const WILDCARD_COMMON: object = {};

export const MAPPING_DICTIONARY = {
  sku: {
    'sku-0001': '0001',
    'SKU0001': '0001',
    'Sku 1': '0001',
    '0001': '0001',
    'SKU#0001': '0001',
    'sku_0001': '0001',
    'S K U 0 0 0 1': '0001'
  },
  product_name: {
    'product 001': 'Product 001',
    'PRODUCT-001': 'Product 001',
    'Prod Name: 001': 'Product 001',
    '"Product 001"': 'Product 001',
    'Prod001.': 'Product 001'
  },
  packaging_assembly_id: {
    'asm006': 'ASM006',
    'ASM-006': 'ASM006',
    'Assembly 6': 'ASM006',
    '#ASM006': 'ASM006'
  },
  component_name: {
    'flip top': 'Cap',
    'cover': 'Cap',
    'sacet': 'Sachet',
    'botl': 'Bottle'
  },
  component_count: {
    'zero': '0',
    'one': '1',
    'two': '2',
    'three': '3',
    'four': '4',
    'five': '5',
    'six': '6',
    'seven': '7',
    'eight': '8',
    'nine': '9',
    'ten': '10'
  },
  material_category: {
    ...WILDCARD_COMMON,
    'comp': 'Composite',
    'soda lime glass': 'Glass',
    'glas': 'Glass',
    'plastiic': 'Plastic',
    'plasti': 'Plastic',
    'stell': 'Steel',
    'parr': 'Paper',
    'papr': 'Paper',
    'botl': 'Bottle',
  },
  material_subtype: {
    ...WILDCARD_COMMON,
    'al': 'Aluminium',
    'alu': 'Aluminium',
    'aluminum': 'Aluminium',
    'metal (aluminium)': 'Aluminium',
    'paper-cardboard': 'Cardboard',
    'soda lime glass': 'Soda-lime',
    'hdpe': 'PE-HD',
    'ldpe': 'PE-LD',
    'poly propylene': 'PP',
    'pete': 'PET',
    'pp': 'PP',
    'hdp': 'PE-HD',
    'ldp': 'PE-LD',
    'pet': 'PET',
    'composite': 'Composite',
    'supplierdidntconfirmyet': 'No confirmation from supplier yet'
  },
  packaging_level: {
    'primary': 'Primary',
    'p': 'Primary',
    '1': 'Primary',
    'consumer unit': 'Primary',
    'sec': 'Secondary',
    'secondary': 'Secondary',
    '2': 'Secondary',
    'tertiary': 'Tertiary',
    'shipper': 'Tertiary',
    '3': 'Tertiary'
  },
  is_flexible_plastic: {
    'soft': 'Yes',
    'film': 'Yes',
    'rigid': 'No',
    'y': 'Yes',
    'yes': 'Yes',
    'true': 'Yes',
    'no': 'No',
    'n': 'No',
    'false': 'No'
  },
  component_colour: {
    'clear': 'Clear/Transparent',
    'transparent': 'Clear/Transparent',
    'transprent': 'Clear/Transparent',
    'no color added': 'Clear/Transparent',
    'white': 'Light Coloured',
    'light pale or pale plastic': 'Light Coloured',
    'pale': 'Light Coloured',
    'light': 'Light Coloured',
    'blk': 'Dark coloured',
    'black': 'Dark coloured',
    'carbon black': 'Dark coloured',
    'dark': 'Dark coloured',
    'brwon': 'Dark coloured',
    'blak': 'Dark coloured'
  },
  pcr_content_pct: {
    // No dictionary mapping needed - this is a mathematical processor
  },
  recycled_content_cert_en15343: {
    'yes': 'Yes',
    'no': 'No',
    'available': 'Yes',
    'pending': 'No',
    'y': 'Yes',
    'n': 'No',
    'true': 'Yes',
    'false': 'No'
  },
  contact_with_dg: {
    'yes': 'Yes',
    'no': 'No',
    'y': 'Yes',
    'n': 'No',
    'true': 'Yes',
    'false': 'No',
    'hazardous': 'Yes',
  },
  packaging_format: {
    'cap': 'Closure',
    'flip-top': 'Closure',
    'top': 'Closure',
    'pump': 'Dispenser',
    'trigger': 'Dispenser',
    'tin': 'Can',
    'canister': 'Can',
    'shipper': 'Box (corrugated)',
    'polybag': 'Bag',
    'sleeve': 'Sleeve',
    'wrap': 'Wrap (shrink/stretch)'
  },
  svhc_presence: {
    'yes': 'Yes',
    'no': 'No',
    'y': 'Yes',
    'n': 'No',
    'true': 'Yes',
    'false': 'No',
    'SVHC': 'Yes',
    'candidate': 'Yes'
  },
  recyclability_grade: {
    'a': 'A',
    'a+': 'A',
    'b (italy)': 'B',
    'good': 'B',
    'unknown': ''
  },
  is_reusable: {
    'yes': 'Yes',
    'no': 'No',
    'y': 'Yes',
    'n': 'No',
    'true': 'Yes',
    'false': 'No',
    'returnable': 'Yes',
    'multi-use': 'Yes'
  },
  food_contact_safe: {
    'yes': 'Yes',
    'no': 'No',
    'y': 'Yes',
    'n': 'No',
    'true': 'Yes',
    'false': 'No',
    'fc': 'Yes',
    'compliant': 'Yes',
    'pending': 'No'
  },
  cosmetics_contact_safe: {
    'yes': 'Yes',
    'no': 'No',
    'y': 'Yes',
    'n': 'No',
    'true': 'Yes',
    'false': 'No',
    'cosmetics ok': 'Yes'
  },
  pfas_concern: {
    'pfas-free': 'No',
    'unknown': 'Unknown',
    'n': 'No',
    'na': 'Unknown',
    'suspected': 'Yes',
    'yes': 'Yes',
    'no': 'No',
    'y': 'Yes',
    'true': 'Yes',
    'false': 'No'
  },
  material_country_of_origin: {
    ...COUNTRY_MAPPINGS,
    'polnad': 'PL'
  },
  composite_material_1_name: {
    ...CHEMICAL_MAPPINGS,
    ...MATERIAL_MAPPINGS,
    'plastic': 'Plastic'
  },
  composite_material_2_name: {
    ...CHEMICAL_MAPPINGS,
    ...MATERIAL_MAPPINGS
  },
  composite_material_3_name: {
    ...CHEMICAL_MAPPINGS,
    ...MATERIAL_MAPPINGS
  },
  un_certified: {
    'un': 'Yes',
    'y': 'Yes',
    'yes': 'Yes',
    'certified': 'Yes',
    'no': 'No',
    'n': 'No',
    'true': 'Yes',
    'false': 'No'
  },
  data_flag: {
    '0': '0',
    '1': '1',
    'ok': 'OK',
    'err': 'REVIEW',
    'check': 'REVIEW',
    '!': 'REVIEW'
  },
  compostable: {
    'yes': 'Yes',
    'no': 'No',
    'y': 'Yes',
    'n': 'No',
    'true': 'Yes',
    'false': 'No',
    'compostable': 'Yes',
    'non-compostable': 'No'
  },
  reuse_system_participation: {
    'yes': 'Yes',
    'no': 'No',
    'y': 'Yes',
    'n': 'No',
    'true': 'Yes',
    'false': 'No',
    'participating': 'Yes',
    'not participating': 'No'
  },
  refillable: {
    'yes': 'Yes',
    'no': 'No',
    'y': 'Yes',
    'n': 'No',
    'true': 'Yes',
    'false': 'No',
    'refillable': 'Yes',
    'non-refillable': 'No'
  },
  restricted_metal_presence: {
    'yes': 'Yes',
    'no': 'No',
    'y': 'Yes',
    'n': 'No',
    'true': 'Yes',
    'false': 'No',
    'present': 'Yes',
    'not present': 'No'
  }
};

/**
 * Regex patterns for data processing
 * Each pattern corresponds to a specific column type
 */
export const PROCESSING_REGEX = {
  sku: {
    // Extract only numeric characters
    pattern: /[^0-9]/g,
    replacement: ''
  },
  product_name: {
    // Keep only alphanumeric characters (no spaces)
    pattern: /[^a-zA-Z0-9]/g,
    replacement: ''
  },
  packaging_assembly_id: {
    // Keep only alphanumeric characters (no spaces, hyphens, etc.)
    pattern: /[^a-zA-Z0-9]/g,
    replacement: ''
  },
  component_name: {
    // Keep only alphabetic characters (no numbers, spaces, special characters)
    pattern: /[^a-zA-Z]/g,
    replacement: ''
  },
  component_count: {
    // Keep only digits and decimal point (remove all other characters)
    pattern: /[^0-9.]/g,
    replacement: ''
  },
  material_category: {
    // Remove numbers and spaces, keep only alphabetic characters
    pattern: /[^a-zA-Z]/g,
    replacement: ''
  },
  material_subtype: {
    // Remove numbers and spaces, keep only alphabetic characters and hyphens
    pattern: /[^a-zA-Z-]/g,
    replacement: ''
  },
  packaging_level: {
    // Keep only alphanumeric characters and spaces (remove special characters)
    pattern: /[^a-zA-Z0-9\s]/g,
    replacement: ''
  },
  is_flexible_plastic: {
    // Keep only alphanumeric characters (remove special characters and spaces)
    pattern: /[^a-zA-Z0-9]/g,
    replacement: ''
  },
  component_colour: {
    // Keep only alphanumeric characters and spaces (remove special characters)
    pattern: /[^a-zA-Z0-9\s]/g,
    replacement: ''
  },
  pcr_content_pct: {
    // Extract numeric values, handle percentages and special characters
    pattern: /[^0-9.]/g,
    replacement: ''
  },
  recycled_content_cert_en15343: {
    // Keep only alphanumeric characters (remove special characters and spaces)
    pattern: /[^a-zA-Z0-9]/g,
    replacement: ''
  },
  contact_with_dg: {
    // Keep only alphanumeric characters and spaces (remove special characters)
    pattern: /[^a-zA-Z0-9\s]/g,
    replacement: ''
  },
  packaging_format: {
    // Keep only alphanumeric characters, spaces, and hyphens (remove special characters)
    pattern: /[^a-zA-Z0-9\s-]/g,
    replacement: ''
  },
  svhc_presence: {
    // Keep only alphanumeric characters, spaces, and decimal points (remove special characters except %)
    pattern: /[^a-zA-Z0-9\s.%]/g,
    replacement: ''
  },
  svhc_concentration_pct: {
    // Extract numeric values, allow decimal point only
    pattern: /[^0-9.]/g,
    replacement: ''
  },
  recyclability_grade: {
    // Keep letters, digits, spaces, parentheses and plus; strip quotes and other symbols
    pattern: /[^a-zA-Z0-9\s()+]/g,
    replacement: ''
  },
  is_reusable: {
    // Keep alphanumeric, spaces and hyphens
    pattern: /[^a-zA-Z0-9\s-]/g,
    replacement: ''
  },
  food_contact_safe: {
    // Keep alphanumeric, spaces and slashes (for EU 10/2011)
    pattern: /[^a-zA-Z0-9\s\/]/g,
    replacement: ''
  },
  cosmetics_contact_safe: {
    // Keep alphanumeric, spaces and slashes (for Reg 1223/2009)
    pattern: /[^a-zA-Z0-9\s\/]/g,
    replacement: ''
  },
  pfas_concern: {
    // Keep alphanumeric and spaces (for Yes/No/Unknown values)
    pattern: /[^a-zA-Z0-9\s]/g,
    replacement: ''
  },
  material_country_of_origin: {
    // Keep alphanumeric and spaces (for country names and codes)
    pattern: /[^a-zA-Z0-9\s]/g,
    replacement: ''
  },
  composite_material_1_name: {
    // Keep alphanumeric, spaces, and hyphens (for material names like Paper-Cardboard)
    pattern: /[^a-zA-Z0-9\s-]/g,
    replacement: ''
  },
  composite_material_2_name: {
    // Keep alphanumeric, spaces, and hyphens (for material names like PE-LD)
    pattern: /[^a-zA-Z0-9\s-]/g,
    replacement: ''
  },
  composite_material_3_name: {
    // Keep alphanumeric, spaces, and hyphens (for material names like Cardboard)
    pattern: /[^a-zA-Z0-9\s-]/g,
    replacement: ''
  },
  un_certified: {
    // Keep alphanumeric and spaces (for UN certification values)
    pattern: /[^a-zA-Z0-9\s]/g,
    replacement: ''
  },
  composite_material_1_pct: {
    // Extract numeric values, allow decimal point only (same as pcr_content_pct)
    pattern: /[^0-9.]/g,
    replacement: ''
  },
  composite_material_2_pct: {
    // Extract numeric values, allow decimal point only (same as pcr_content_pct)
    pattern: /[^0-9.]/g,
    replacement: ''
  },
  composite_material_3_pct: {
    // Extract numeric values, allow decimal point only (same as pcr_content_pct)
    pattern: /[^0-9.]/g,
    replacement: ''
  },
  legacy_code: {
    // Keep alphanumeric characters and hyphens (for legacy codes like LG-6728)
    pattern: /[^a-zA-Z0-9-]/g,
    replacement: ''
  },
  data_reviewer: {
    // Keep only letters and spaces (for names like Priya S.)
    pattern: /[^a-zA-Z\s]/g,
    replacement: ''
  },
  data_flag: {
    // Keep alphanumeric characters, spaces, and special characters like ! (for data flag values)
    pattern: /[^a-zA-Z0-9\s!]/g,
    replacement: ''
  },
  component_id: {
    // Keep only alphanumeric characters (no spaces, hyphens, etc.)
    pattern: /[^a-zA-Z0-9]/g,
    replacement: ''
  },
  recycled_content_type: {
    // Keep alphanumeric and allowed special characters: , - . : ; /
    pattern: /[^a-zA-Z0-9\s,\-.:;\/]/g,
    replacement: ''
  },
  compostable: {
    // Keep only alphanumeric characters (remove special characters and spaces)
    pattern: /[^a-zA-Z0-9]/g,
    replacement: ''
  },
  reuse_system_participation: {
    // Keep only alphanumeric characters (remove special characters and spaces)
    pattern: /[^a-zA-Z0-9]/g,
    replacement: ''
  },
  refillable: {
    // Keep only alphanumeric characters (remove special characters and spaces)
    pattern: /[^a-zA-Z0-9]/g,
    replacement: ''
  },
  recyclability_assessment_method: {
    // Keep alphanumeric and allowed special characters: , - . : ; /
    pattern: /[^a-zA-Z0-9\s,\-.:;\/]/g,
    replacement: ''
  },
  dimensions_length_mm: {
    // Extract numeric values, allow decimal point only
    pattern: /[^0-9.]/g,
    replacement: ''
  },
  dimensions_width_mm: {
    // Extract numeric values, allow decimal point only
    pattern: /[^0-9.]/g,
    replacement: ''
  },
  dimensions_height_mm: {
    // Extract numeric values, allow decimal point only
    pattern: /[^0-9.]/g,
    replacement: ''
  },
  restricted_metal_presence: {
    // Keep only alphanumeric characters (remove special characters and spaces)
    pattern: /[^a-zA-Z0-9]/g,
    replacement: ''
  }
};
