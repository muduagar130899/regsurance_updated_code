/**
 * SKU Search Type Constants
 * Used to identify whether a search is for a single SKU or multiple SKUs
 */
export const SKU_SEARCH_TYPE = {
  SINGLE: 'SINGLE',
  MULTIPLE: 'MULTIPLE',
} as const;

export type SKUSearchType = typeof SKU_SEARCH_TYPE[keyof typeof SKU_SEARCH_TYPE];
