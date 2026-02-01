import { FRONTEND_DEFAULT_SELECTED_COLUMNS_IN_MODAL } from '@common-library';
export interface UploadHeaders {
  headersMapped: number;
  original: string[];
  standardizedHeaders: string[];
  structuredMapping: Record<string, { original: string; refined: string }>;
}

export interface MatchingRow {
  rowIndex: number;
  data: Record<string, string>;
}

export interface SearchResultItem {
  sku: string;
  uploadId: string;
  headers: UploadHeaders;
  matchingRows: MatchingRow[];
}

export interface SearchResponseData {
  success: boolean;
  message: string;
  data: SearchResultItem[];
}

export interface MultipleSearchResponse extends SearchResponseData {
  notFound: string[];
  summary: {
    total: number;
    found: number;
    notFound: number;
  };
}

export const DEFAULT_COLUMN_FIELDS: string[] = [...FRONTEND_DEFAULT_SELECTED_COLUMNS_IN_MODAL];

export type ViewType = 'single' | 'multiple' | 'download-extract';
