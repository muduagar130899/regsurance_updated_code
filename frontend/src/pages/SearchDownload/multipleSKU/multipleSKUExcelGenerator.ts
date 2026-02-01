import writeXlsxFile, { type Cell } from "write-excel-file";
import type { MultipleSearchResponse } from "../common/types";
import { getFieldNameFromRefinedName } from '@common-library';

interface GenerateMultipleSKUExcelParams {
  searchResults: MultipleSearchResponse | null;
  selectedColumns: string[];
}

const EXCEL_EXPORT_FILE_NAME = `RegSurance_Multiple_SKU_data_export_${new Date().toISOString().split('T')[0]}.xlsx`;

export const generateMultipleSKUExcel = async ({ 
  searchResults, 
  selectedColumns 
}: GenerateMultipleSKUExcelParams): Promise<void> => {
  if (!searchResults?.data || selectedColumns.length === 0) {
    throw new Error("No data or columns available");
  }

  // Build all rows with styling information
  const allRows: Array<Array<Cell | null | undefined>> = [];

  // Data Table Section
  // Flatten all rows from all SKUs
  const allDataRows: Array<Record<string, string | number>> = [];
  
  searchResults.data.forEach((result) => {
    const structuredMapping = result.headers?.structuredMapping || {};
    
    result.matchingRows.forEach((row) => {
      const rowData: Record<string, string | number> = {
        sku: result.sku,
      };
      
      // Add data for each selected column
      selectedColumns.forEach((columnName) => {
        // Convert display name to backend field name (e.g., "Component ID" -> "component_id")
        const backendFieldName = getFieldNameFromRefinedName(columnName);
        let dataKey: string | undefined;
        
        if (backendFieldName && structuredMapping[backendFieldName]) {
          // Use backend field name directly
          dataKey = backendFieldName;
        } else {
          // Fallback: try case-insensitive match with refined value
          const normalizedColumnName = columnName.toLowerCase().trim();
          dataKey = Object.keys(structuredMapping).find(
            key => structuredMapping[key]?.refined?.toLowerCase().trim() === normalizedColumnName
          );
        }
        
        if (dataKey && row.data[dataKey] !== undefined) {
          rowData[columnName] = String(row.data[dataKey] || '-');
        } else {
          rowData[columnName] = '-';
        }
      });
      
      allDataRows.push(rowData);
    });
  });

  // Build header row - SKU column first, then selected columns
  const headerRow: Cell[] = [];

  selectedColumns.forEach((column) => {
    headerRow.push({
      value: column,
      fontWeight: 'bold',
      height: 23,
      fontSize: 16,
      borderColor: '#000000',
      borderStyle: 'thin' as const,
      leftBorderColor: '#000000',
      leftBorderStyle: 'thin' as const,
      rightBorderColor: '#000000',
      rightBorderStyle: 'thin' as const,
      topBorderColor: '#000000',
      topBorderStyle: 'thin' as const,
      bottomBorderColor: '#000000',
      bottomBorderStyle: 'thin' as const,
      align: 'left',
      alignVertical: 'center'
    });
  });

  allRows.push(headerRow);

  // Build data rows
  allDataRows.forEach((rowData) => {
    const dataRow: Cell[] = [];

    selectedColumns.forEach((column) => {
      dataRow.push({
        value: String(rowData[column] || '-'),
        fontSize: 14,
        height: 21,
        borderColor: '#000000',
        borderStyle: 'thin' as const,
        leftBorderColor: '#000000',
        leftBorderStyle: 'thin' as const,
        rightBorderColor: '#000000',
        rightBorderStyle: 'thin' as const,
        topBorderColor: '#000000',
        topBorderStyle: 'thin' as const,
        bottomBorderColor: '#000000',
        bottomBorderStyle: 'thin' as const,
        align: 'left',
        alignVertical: 'center'
      });
    });

    allRows.push(dataRow);
  });

  // Calculate dynamic column widths based on content
  const maxColumns = 1 + selectedColumns.length; // Data table: 1 SKU column + selected columns

  // Initialize arrays to track maximum text length per column
  const maxTextLengths: number[] = new Array(maxColumns).fill(0);
  const headerTextLengths: number[] = new Array(maxColumns).fill(0);
  
  // Calculate maximum text length for each column across ALL rows (including headers)
  // Also track header text lengths separately to account for bold font taking more space
  allRows.forEach((row, rowIndex) => {
    if (row && Array.isArray(row)) {
      const isHeaderRow = rowIndex === 0; // First row is the header
      row.forEach((cell, colIndex) => {
        if (colIndex < maxColumns && cell && typeof cell.value !== 'undefined' && cell.value !== null) {
          const cellText = String(cell.value);
          const textLength = cellText.length;
          // Track the maximum text length for this column (including headers)
          maxTextLengths[colIndex] = Math.max(maxTextLengths[colIndex], textLength);
          // Track header text lengths separately
          if (isHeaderRow) {
            headerTextLengths[colIndex] = textLength;
          }
        }
      });
    }
  });

  // Set column widths: minimum 25 points, but expand based on max text length in that column
  // Excel column width units: approximately 1 unit per character for standard font
  // Bold headers take more space, so add extra padding for header columns
  const columnWidths: number[] = maxTextLengths.map((maxTextLength, colIndex) => {
    const headerLength = headerTextLengths[colIndex] || 0;
    // For columns with headers, add extra padding since bold text takes more space
    // Use the larger of: max data length or header length with extra padding
    const headerWidth = headerLength > 0 ? headerLength + 15 : 0; // Extra padding for bold headers
    const dataWidth = maxTextLength + 8; // Standard padding for data
    // Use the larger width to ensure both headers and data fit
    const calculatedWidth = Math.max(headerWidth, dataWidth);
    // Minimum width is 25 points for all columns
    // Use calculated width if it's larger than minimum
    return Math.max(calculatedWidth, 25);
  });

  // Write Excel file
  await writeXlsxFile(allRows, {
    fileName: EXCEL_EXPORT_FILE_NAME,
    columns: columnWidths.map((width) => ({ width }))
  });
};

