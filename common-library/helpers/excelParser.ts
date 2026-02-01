import XLSX from 'xlsx';

/**
 * Parse Excel file and extract headers and data
 * 
 * IMPORTANT: All headers are converted to lowercase immediately for consistent matching.
 * This ensures case-insensitive matching across the entire application.
 * 
 * @param filePath - Path to the Excel file
 * @returns Object with lowercase headers and data rows
 */
export const parseExcelFile = (filePath: string) => {
    const workbook = XLSX.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as unknown[][];

    if (data.length === 0) {
        throw new Error("Excel file is empty");
    }

    // Convert headers to lowercase immediately for consistent matching across the application
    // All header comparisons throughout the app use lowercase for case-insensitive matching
    const headers = data[0].map((header: unknown) => String(header || "").trim().toLowerCase());
    const result: Record<string, string>[] = [];

    // Use lowercase headers as keys for data objects
    for (let i = 1; i < data.length; i++) {
        const row = data[i];

        if (row) {
            const rowObject: Record<string, string> = {};
            headers.forEach((header: string, index: number) => {
                rowObject[header] = String(row[index] || "").trim();
            });

            result.push(rowObject);
        }
    }

    // Return lowercase headers for consistent matching
    return { headers, data: result };
};
