import XLSX from 'xlsx';

export const convertJSONToExcelBuffer = (jsonData: any[], sheetName = 'Errors'): Buffer => {
    try {
        // Convert first column (Row) numbers to strings for left alignment
        const processedData = jsonData.map(row => ({
            ...row,
            Row: String(row.Row) // Convert to string
        }));

        // 1) Write header row (bold), 2) one blank row, 3) data from row 3
        const columns = Object.keys(processedData[0] || {});
        // Header in first row
        const ws = XLSX.utils.aoa_to_sheet([columns]);
        // Blank separator row
        XLSX.utils.sheet_add_aoa(ws, [[]], { origin: { r: 1, c: 0 } });
        // Data starting at A3 (row index 2)
        XLSX.utils.sheet_add_json(ws, processedData, {
            origin: 'A3',
            header: columns,
            skipHeader: true,
        });
        const wb = XLSX.utils.book_new();

        // Make header bold
        for (let col = 0; col < columns.length; col++) {
            const cellAddress = XLSX.utils.encode_cell({ r: 0, c: col });
            if (!ws[cellAddress]) ws[cellAddress] = { v: columns[col] } as any;
            (ws[cellAddress] as any).s = { ...(ws[cellAddress] as any).s, font: { bold: true } };
        }

        // Calculate dynamic column widths based on content (based on data including headers)
        const columnWidths = calculateColumnWidths(processedData);
        ws['!cols'] = columnWidths;

        // Set left alignment for all cells (data starts at row index 2)
        setLeftAlignment(ws, processedData, 2);

        XLSX.utils.book_append_sheet(wb, ws, sheetName);

        const excelBuffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

        return excelBuffer;
    } catch (error) {
        console.error('Error converting JSON to Excel buffer:', error);

        throw error;
    }
};

// Helper function to calculate optimal column widths
const calculateColumnWidths = (jsonData: any[]): any[] => {
    if (!jsonData || jsonData.length === 0) {
        return [];
    }

    // Get all column names from the first object
    const columns = Object.keys(jsonData[0]);
    const columnWidths = [];

    for (const column of columns) {
        let maxWidth = column.length; // Start with header width

        // Check each row for this column
        for (const row of jsonData) {
            const cellValue = String(row[column] || '');
            const cellWidth = cellValue.length;
            
            if (cellWidth > maxWidth) {
                maxWidth = cellWidth;
            }
        }

        // Add minimal padding (minimum 8, maximum 50 characters)
        const paddedWidth = Math.max(8, Math.min(maxWidth + 1, 50));
        columnWidths.push({ wch: paddedWidth });
    }

    return columnWidths;
};

// Helper function to set left alignment for all cells
const setLeftAlignment = (ws: any, jsonData: any[], dataStartRowIndex: number = 1): void => {
    if (!jsonData || jsonData.length === 0) {
        return;
    }

    const columns = Object.keys(jsonData[0]);
    
    // Set alignment for header row (row 1)
    for (let col = 0; col < columns.length; col++) {
        const cellAddress = XLSX.utils.encode_cell({ r: 0, c: col });
        if (!ws[cellAddress]) ws[cellAddress] = { v: columns[col] };
        ws[cellAddress].s = { alignment: { horizontal: 'left' } };
    }

    // Set alignment for data rows (offset by dataStartRowIndex)
    for (let row = 0; row < jsonData.length; row++) {
        for (let col = 0; col < columns.length; col++) {
            const cellAddress = XLSX.utils.encode_cell({ r: row + dataStartRowIndex, c: col });
            if (ws[cellAddress]) {
                if (!ws[cellAddress].s) ws[cellAddress].s = {};
                ws[cellAddress].s.alignment = { horizontal: 'left' };
                
                // Set first column (Row) to text format for left alignment
                if (col === 0) {
                    ws[cellAddress].s.numFmt = '@'; // Text format
                }
            }
        }
    }
};

