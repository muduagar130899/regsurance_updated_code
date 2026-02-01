import writeXlsxFile, { type Cell } from "write-excel-file";
import type { ColumnsType } from "antd/es/table";
import { getFieldNameFromRefinedName } from '@common-library';

interface SearchResponseData {
  success: boolean;
  message: string;
  data: Array<{
    headers: {
      headersMapped: number;
      original: string[];
      standardizedHeaders: string[];
      structuredMapping: Record<string, { original: string; refined: string }>;
    };
    matchingRows: Array<{
      rowIndex: number;
      data: Record<string, string>;
    }>;
  }>;
}

interface GetPivotTableConfigParams {
  searchResponseData: SearchResponseData | null;
  selectedColumns: string[];
}

const EXCEL_EXPORT_FILE_NAME = `RegSurance_SKU_data_export_${new Date().toISOString().split('T')[0]}.xlsx`;

export const getPivotTableConfig = ({ searchResponseData, selectedColumns }: GetPivotTableConfigParams) => {
  if (!searchResponseData?.data || selectedColumns.length === 0) return { columns: [], dataSource: [] };

  const summaryFields = ['Product SKU', 'Product Name', 'Packaging Assembly ID'];
  const filteredColumns = selectedColumns.filter(column => !summaryFields.includes(column));

  // Flatten all matching rows with their headers mapping (can be empty)
  const rowsWithHeaders = searchResponseData.data.flatMap(upload => {
    const structuredMapping = upload.headers?.structuredMapping || {} as Record<string, { original: string; refined: string }>;
    return (upload.matchingRows || []).map(row => ({ row, structuredMapping }));
  });

  // Find Packaging Level column
  const packagingLevelColumn = filteredColumns.find(column => 
    column.toLowerCase().includes('packaging') && column.toLowerCase().includes('level')
  );

  const getValueByRefined = (
    structuredMapping: Record<string, { original: string; refined: string }>,
    displayName: string, // Display name from selectedColumns (e.g., "Component ID")
    rowData: Record<string, string | number | boolean | null | undefined>
  ) => {
    // Convert display name to backend field name (e.g., "Component ID" -> "component_id")
    const backendFieldName = getFieldNameFromRefinedName(displayName);
    if (backendFieldName && structuredMapping[backendFieldName]) {
      // Use backend field name directly to get value from rowData
      return rowData?.[backendFieldName] ?? '-';
    }
    // Fallback: try case-insensitive match with refined value
    const normalizedDisplayName = displayName.toLowerCase().trim();
    const dataKey = Object.keys(structuredMapping).find(key => 
      structuredMapping[key]?.refined?.toLowerCase().trim() === normalizedDisplayName
    );
    return dataKey ? rowData?.[dataKey] ?? '-' : '-';
  };

  if (!packagingLevelColumn) {
    const firstColumn = filteredColumns[0];
    const otherColumns = filteredColumns.slice(1);

    const uniqueValues = [...new Set(rowsWithHeaders.map(({ row, structuredMapping }) => (
      getValueByRefined(structuredMapping, firstColumn, row.data)
    )))] as string[];

    // Build Ant Design Table columns
    const columns: ColumnsType = [
      {
        title: firstColumn,
        dataIndex: 'label',
        key: 'label',
        className: 'crm-search-download-file__pivot-label',
        onHeaderCell: () => ({
          className: 'crm-search-download-file__pivot-header crm-search-download-file__pivot-label',
        }),
        fixed: 'left',
      },
      ...uniqueValues.map((value, index) => ({
        title: value,
        dataIndex: `value_${index}`,
        key: `value_${index}`,
        className: 'crm-search-download-file__pivot-cell',
        onHeaderCell: () => ({
          className: 'crm-search-download-file__pivot-header',
        }),
      }))
    ];

    // Build dataSource
    const dataSource = otherColumns.map((column, rowIndex) => {
      const row: Record<string, string> = { key: `row_${rowIndex}`, label: column };
      uniqueValues.forEach((uniqueValue, colIndex) => {
        const match = rowsWithHeaders.find(({ row, structuredMapping }) => (
          getValueByRefined(structuredMapping, firstColumn, row.data) === uniqueValue
        ));
        row[`value_${colIndex}`] = match ? String(getValueByRefined(match.structuredMapping, column, match.row.data)) : '-';
      });
      return row;
    });

    return { columns, dataSource };
  }

  // Build columns per matching row, with Packaging Level as header; duplicate consecutive levels show blank header
  // Sort Packaging Levels in ascending order: Primary (1st) → Secondary (2nd) → Tertiary (3rd)
  const packagingLevelOrder: Record<string, number> = {
    'Primary': 1,     // First position
    'Secondary': 2,   // Second position
    'Tertiary': 3,    // Third position
  };

  const orderedColumns = rowsWithHeaders
    .map(({ row, structuredMapping }) => ({
      level: String(getValueByRefined(structuredMapping, packagingLevelColumn, row.data)),
      row,
      structuredMapping
    }))
    .sort((a, b) => {
      const orderA = packagingLevelOrder[a.level] ?? 999; // Unknown levels go to end
      const orderB = packagingLevelOrder[b.level] ?? 999;
      return orderA - orderB; // Ascending sort: 1 (Primary) → 2 (Secondary) → 3 (Tertiary)
    });
  
  // If no data, return empty structure but keep columns structure
  if (orderedColumns.length === 0) {
    // Get other columns (excluding Packaging Level) to create row structure
    const otherColumns = filteredColumns.filter(col => col !== packagingLevelColumn);
    
    const columns: ColumnsType = [
      {
        title: packagingLevelColumn || 'Packaging Level',
        dataIndex: 'label',
        key: 'label',
        className: 'crm-search-download-file__pivot-label',
        onHeaderCell: () => ({
          className: 'crm-search-download-file__pivot-header crm-search-download-file__pivot-label',
        }),
      },
      {
        title: '',
        dataIndex: 'value_0',
        key: 'value_0',
        className: 'crm-search-download-file__pivot-cell',
        onHeaderCell: () => ({
          className: 'crm-search-download-file__pivot-header',
        }),
      },
    ];
    
    // Create empty rows for each other column
    const dataSource = otherColumns.map((column, rowIndex) => ({
      key: `row_${rowIndex}`,
      label: column,
      value_0: '',
    }));
    
    return { columns, dataSource };
  }

  // Calculate colSpan for each header - track which indices should be merged
  const headerMetadata: Array<{ title: string; colSpan: number; isFirstInGroup: boolean }> = [];
  
  for (let i = 0; i < orderedColumns.length; i++) {
    const currentLevel = orderedColumns[i].level;
    const prevLevel = i > 0 ? orderedColumns[i - 1].level : null;
    
    if (i === 0 || currentLevel !== prevLevel) {
      // First occurrence of this level - count how many consecutive duplicates follow
      let colSpan = 1;
      for (let j = i + 1; j < orderedColumns.length; j++) {
        if (orderedColumns[j].level === currentLevel) {
          colSpan++;
        } else {
          break;
        }
      }
      headerMetadata.push({
        title: currentLevel,
        colSpan: colSpan,
        isFirstInGroup: true,
      });
    } else {
      // Duplicate - will be merged with colSpan: 0
      headerMetadata.push({
        title: '',
        colSpan: 0,
        isFirstInGroup: false,
      });
    }
  }

  const otherColumns = filteredColumns.filter(column => column !== packagingLevelColumn);

  // Build Ant Design Table columns with colSpan support
  const columns: ColumnsType = [
    {
      title: packagingLevelColumn,
      dataIndex: 'label',
      key: 'label',
      className: 'crm-search-download-file__pivot-label',
      onHeaderCell: () => ({
        className: 'crm-search-download-file__pivot-header crm-search-download-file__pivot-label',
      }),
    },
    ...headerMetadata.map((meta, index) => ({
      title: meta.title,
      dataIndex: `value_${index}`,
      key: `value_${index}`,
      className: 'crm-search-download-file__pivot-cell',
      onHeaderCell: () => {
        const cellProps: { className: string; colSpan?: number } = {
          className: meta.isFirstInGroup ? 'crm-search-download-file__pivot-header' : 'crm-search-download-file__pivot-header-empty',
        };
        
        if (!meta.isFirstInGroup) {
          // Hide duplicate headers
          cellProps.colSpan = 0;
        } else if (meta.colSpan > 1) {
          // Merge headers for consecutive duplicates
          cellProps.colSpan = meta.colSpan;
        }
        
        return cellProps;
      },
    }))
  ];

  // Build dataSource
  const dataSource = otherColumns.map((column, rowIndex) => {
    const row: Record<string, string> = { key: `row_${rowIndex}`, label: column };
    orderedColumns.forEach((col, colIndex) => {
      row[`value_${colIndex}`] = String(getValueByRefined(col.structuredMapping, column, col.row.data));
    });
    return row;
  });

  return { columns, dataSource };
};

interface GenerateExcelParams {
  searchResponseData: SearchResponseData | null;
  selectedColumns: string[];
}

export const generateSingleSKUExcel = async ({ searchResponseData, selectedColumns }: GenerateExcelParams): Promise<void> => {
  if (!searchResponseData?.data || selectedColumns.length === 0) {
    throw new Error("No data or columns available");
  }

  // 1. Summary Table Section
  const firstUpload = searchResponseData?.data?.[0];
  const firstRow = firstUpload?.matchingRows?.[0]?.data || {} as Record<string, string>;
  
  // Build all rows with styling information
  // Note: Array can contain null/undefined for spanned cells
  const allRows: Array<Array<Cell | null | undefined>> = [];
  
  // Summary data rows - first column bold 14px with borders, second column regular 14px, height 23
  // No header row - directly start with data
  allRows.push([
    { 
      value: 'Product SKU', 
      fontWeight: 'bold', 
      fontSize: 14, 
      height: 23,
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
    },
    { 
      value: firstRow.product_sku || '', 
      fontSize: 14,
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
    }
  ]);
  allRows.push([
    { 
      value: 'Product Name', 
      fontWeight: 'bold', 
      fontSize: 14, 
      height: 23,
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
    },
    { 
      value: firstRow.product_name || '', 
      fontSize: 14,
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
    }
  ]);
  allRows.push([
    { 
      value: 'Packaging Assembly ID', 
      fontWeight: 'bold', 
      fontSize: 14, 
      height: 23,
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
    },
    { 
      value: firstRow.packaging_assembly_id || '', 
      fontSize: 14,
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
    }
  ]);
  
  // Add blank rows as separator
  allRows.push([
    { value: '', height: 23 },
    { value: '' }
  ]);
  allRows.push([
    { value: '', height: 23 },
    { value: '' }
  ]);

  // 2. Pivot Table Section
  const { columns, dataSource } = getPivotTableConfig({ searchResponseData, selectedColumns });
  
  if (columns.length > 0) {
    // Handle empty dataSource case - create displayDataSource
    let displayDataSource = dataSource;
    if (dataSource.length === 0 && columns.length > 1) {
      const summaryFields = ['Product SKU', 'Product Name', 'Packaging Assembly ID'];
      const filteredColumns = selectedColumns.filter(column => !summaryFields.includes(column));
      const packagingLevelColumn = filteredColumns.find(column => 
        column.toLowerCase().includes('packaging') && column.toLowerCase().includes('level')
      );
      const otherColumns = filteredColumns.filter(col => col !== packagingLevelColumn);
      
      displayDataSource = otherColumns.map((column, rowIndex) => {
        const rowData: Record<string, string> = {
          key: `row_${rowIndex}`,
          label: column,
        };
        for (let i = 1; i < columns.length; i++) {
          const col = columns[i];
          if ('dataIndex' in col && col.dataIndex) {
            rowData[String(col.dataIndex)] = '';
          }
        }
        return rowData;
      });
    }

    // Build header row for pivot table with colSpan support for merged cells
    // Rebuild header metadata to get colSpan information
    const summaryFields = ['Product SKU', 'Product Name', 'Packaging Assembly ID'];
    const filteredColumns = selectedColumns.filter(column => !summaryFields.includes(column));
    const packagingLevelColumn = filteredColumns.find(column => 
      column.toLowerCase().includes('packaging') && column.toLowerCase().includes('level')
    );
    
    let headerMetadata: Array<{ title: string; colSpan: number; isFirstInGroup: boolean }> = [];
    
    if (packagingLevelColumn && searchResponseData?.data) {
      const rowsWithHeaders = searchResponseData.data.flatMap(upload => {
        const structuredMapping = upload.headers?.structuredMapping || {} as Record<string, { original: string; refined: string }>;
        return (upload.matchingRows || []).map(row => ({ row, structuredMapping }));
      });
      
      const getValueByRefined = (
        structuredMapping: Record<string, { original: string; refined: string }>,
        displayName: string, // Display name from selectedColumns (e.g., "Component ID")
        rowData: Record<string, string | number | boolean | null | undefined>
      ) => {
        // Convert display name to backend field name (e.g., "Component ID" -> "component_id")
        const backendFieldName = getFieldNameFromRefinedName(displayName);
        if (backendFieldName && structuredMapping[backendFieldName]) {
          // Use backend field name directly to get value from rowData
          return rowData?.[backendFieldName] ?? '-';
        }
        // Fallback: try case-insensitive match with refined value
        const normalizedDisplayName = displayName.toLowerCase().trim();
        const dataKey = Object.keys(structuredMapping).find(key => 
          structuredMapping[key]?.refined?.toLowerCase().trim() === normalizedDisplayName
        );
        return dataKey ? rowData?.[dataKey] ?? '-' : '-';
      };
      
      const packagingLevelOrder: Record<string, number> = {
        'Primary': 1,
        'Secondary': 2,
        'Tertiary': 3,
      };
      
      const orderedColumns = rowsWithHeaders
        .map(({ row, structuredMapping }) => ({
          level: String(getValueByRefined(structuredMapping, packagingLevelColumn, row.data)),
          row,
          structuredMapping
        }))
        .sort((a, b) => {
          const orderA = packagingLevelOrder[a.level] ?? 999;
          const orderB = packagingLevelOrder[b.level] ?? 999;
          return orderA - orderB;
        });
      
      // Build header metadata with colSpan information
      for (let i = 0; i < orderedColumns.length; i++) {
        const currentLevel = orderedColumns[i].level;
        const prevLevel = i > 0 ? orderedColumns[i - 1].level : null;
        
        if (i === 0 || currentLevel !== prevLevel) {
          let colSpan = 1;
          for (let j = i + 1; j < orderedColumns.length; j++) {
            if (orderedColumns[j].level === currentLevel) {
              colSpan++;
            } else {
              break;
            }
          }
          headerMetadata.push({
            title: currentLevel,
            colSpan: colSpan,
            isFirstInGroup: true,
          });
        } else {
          headerMetadata.push({
            title: '',
            colSpan: 0,
            isFirstInGroup: false,
          });
        }
      }
    } else {
      // No packaging level column or no data - create simple metadata
      headerMetadata = columns.slice(1).map((col) => {
        if ('title' in col) {
          return {
            title: col.title as string || '',
            colSpan: 1,
            isFirstInGroup: true,
          };
        }
        return { title: '', colSpan: 1, isFirstInGroup: true };
      });
    }
    
    // Build header row with span support for merged cells
    const pivotHeaders: Array<Cell | null | undefined> = [];
    
    // First column (label column)
    if (columns.length > 0 && columns[0] && 'title' in columns[0]) {
      pivotHeaders.push({
        value: columns[0].title as string || '',
        fontWeight: 'bold',
        fontSize: 16,
        height: 23, // Set height only on first cell of each row
        borderColor: '#000000',
        borderStyle: 'thin',
        align: 'left',
        alignVertical: 'center'
      });
    }
    
    // Data columns with colSpan support
    // According to write-excel-file docs: if a cell spans N columns, represent as N cells with null for spanned ones
    // Skip entries with colSpan === 0 (duplicates) as they're already handled by the span property
    headerMetadata.forEach((meta) => {
      if (meta.colSpan === 0) {
        // This is a duplicate entry - skip it as it's already represented by nulls from the span
        // Don't push anything here, the nulls are already added when colSpan > 1
        return;
      }
      
      // First cell in a group - use span property if colSpan > 1
      const cell: Cell = {
        value: meta.title,
        fontWeight: 'bold',
        fontSize: 16,
        height: 23,
        borderColor: '#000000',
        borderStyle: 'thin',
        align: 'left',
        alignVertical: 'center'
      };
      
      if (meta.colSpan > 1) {
        // Use span property to merge cells
        cell.span = meta.colSpan;
      }
      
      pivotHeaders.push(cell);
      
      // If colSpan > 1, add null cells for the remaining spanned columns (colSpan - 1 nulls)
      // This ensures the row has the correct number of cells for the merge
      if (meta.colSpan > 1) {
        for (let i = 1; i < meta.colSpan; i++) {
          pivotHeaders.push(null);
        }
      }
    });
    
    // Keep null values as they represent spann ed cells - write-excel-file will handle the merging
    allRows.push(pivotHeaders);

    // Build data rows for pivot table - first column bold 14px with borders, others regular 14px, height 23
    if (displayDataSource.length > 0) {
      displayDataSource.forEach((row) => {
        const pivotRow: Cell[] = [];
        columns.forEach((col, colIndex) => {
          if (colIndex === 0) {
            // First column - bold, height 23, borders, left align, middle vertical
            if ('dataIndex' in col && col.dataIndex) {
              const rowData = row as Record<string, string | number>;
              pivotRow.push({
                value: rowData[String(col.dataIndex)] || '',
                fontWeight: 'bold',
                fontSize: 14,
                height: 23, // Set height on first cell to control row height (library only reads from first cell)
                borderColor: '#000000',
                borderStyle: 'thin',
                align: 'left',
                alignVertical: 'center'
              });
            } else {
              pivotRow.push({ 
                value: '', 
                fontWeight: 'bold', 
                fontSize: 14, 
                height: 23,
                borderColor: '#000000',
                borderStyle: 'thin',
                align: 'left',
                alignVertical: 'center'
              });
            }
          } else {
            // Other columns - regular, borders, center align, middle vertical
            if ('dataIndex' in col && col.dataIndex) {
              const rowData = row as Record<string, string | number>;
              pivotRow.push({
                value: rowData[String(col.dataIndex)] || '',
                fontSize: 14,
                borderColor: '#000000',
                borderStyle: 'thin',
                align: 'left',
                alignVertical: 'center'
              });
            } else {
              pivotRow.push({ 
                value: '', 
                fontSize: 14,
                borderColor: '#000000',
                borderStyle: 'thin',
                align: 'left',
                alignVertical: 'center'
              });
            }
          }
        });
        allRows.push(pivotRow);
      });
    }
  }

  // Calculate dynamic column widths based on content
  const maxColumns = Math.max(
    2, // Summary table has 2 columns
    columns.length > 0 ? columns.length : 0
  );

  // Initialize max widths array with minimum widths
  const maxWidths: number[] = new Array(maxColumns).fill(0);
  
  // Calculate maximum text length for each column
  allRows.forEach((row) => {
    row.forEach((cell, colIndex) => {
      if (colIndex < maxColumns && cell && typeof cell.value !== 'undefined' && cell.value !== null) {
        const cellText = String(cell.value);
        // Calculate width: text length + padding (min 10, add 2 for each character beyond base)
        const textLength = cellText.length;
        // Excel column width is roughly 1 unit per character for standard font
        // Add padding for better readability
        const calculatedWidth = Math.max(textLength + 2, 10);
        maxWidths[colIndex] = Math.max(maxWidths[colIndex], calculatedWidth);
      }
    });
  });

  // Set column widths with minimum of 25 points for all columns
  // If content exceeds minimum, adjust width based on actual content
  const columnWidths: number[] = maxWidths.map((width) => {
    // Minimum width is 25 points for all columns
    const finalWidth = Math.max(width, 25);
    // Apply maximum width cap to prevent excessively wide columns (max 60)
    return Math.min(finalWidth, 60);
  });

  // Write Excel file
  // Note: Row heights are set via the `height` property on the first cell of each row
  await writeXlsxFile(allRows, {
    fileName: EXCEL_EXPORT_FILE_NAME,
    columns: columnWidths.map((width) => ({ width }))
  });
};

