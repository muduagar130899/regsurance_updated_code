import { isCriticalColumn, FIELD_DISPLAY_NAME_MAP } from 'common-library';

/**
 * Creates error mapping from processed MongoDB data
 * Maps processed data errors back to original data structure
 */
export const createErrorMappingFromProcessedData = async (mongoRecord: any) => {
  const errors: any[] = [];
  const { processedData, headers } = mongoRecord;
  
  if (!processedData || !processedData.processed || !processedData.processed.data) {
    console.log('No processed data found in MongoDB record');
    return errors;
  }

  const originalData = processedData.original;
  const processedDataArray = processedData.processed.data;
  const structuredMapping = headers.structuredMapping;

  console.log(`Processing ${processedDataArray.length} rows from MongoDB`);

  processedDataArray.forEach((processedRow: any, index: number) => {
    const { rowIndex, errors: rowErrors } = processedRow;
    
    // Process errors
    if (rowErrors && rowErrors.length > 0) {
      // Get original row data
      const originalRow = originalData[rowIndex];
      if (!originalRow) {
        console.log(`No original data found for row ${rowIndex}`);
        return;
      }

      // Find Component ID from original data
      const componentIdDisplayName = FIELD_DISPLAY_NAME_MAP['component_id'] || 'Component ID';
      const componentIDField = Object.keys(originalRow).find(key => 
        key.toLowerCase().trim() === componentIdDisplayName.toLowerCase().trim()
      );
      const componentID = componentIDField ? originalRow[componentIDField] : 'Unknown';

      // Process each error in the row
      rowErrors.forEach((error: string) => {
        // Extract field name from error message - look for the field name before "is empty" or similar patterns
        let fieldName = '';
        let originalFieldName = '';
        
        // Try to extract field name from different error patterns
        const patterns = [
          /^([^:]+):/,
          /^([^:]+) is empty/,
          /^([^:]+) treated as empty/,
          /^([^:]+) contains complex text/
        ];
        
        for (const pattern of patterns) {
          const match = error.match(pattern);
          if (match) {
            fieldName = match[1].trim();
            break;
          }
        }
        
        if (!fieldName) {
          return;
        }
        
        // Find the original field name from structured mapping
        originalFieldName = fieldName;
        for (const [key, mapping] of Object.entries(structuredMapping)) {
          if ((mapping as any).refined === fieldName) {
            originalFieldName = (mapping as any).original;
            break;
          }
        }

        // Check if field is critical
        const criticality = isCriticalColumn(fieldName) ? 'CRITICAL' : 'NON CRITICAL';

        // Create error object
        const errorObj = {
          Row: rowIndex + 1,
          'Component ID': componentID,
          'Column Name': originalFieldName,
          Status: 'Missing / Not Available',
          Criticality: criticality
        };

        errors.push(errorObj);
      });
    }

    // Skip warnings and info - only process actual errors
  });

  console.log(`Created ${errors.length} error mappings from processed data`);

  return errors;
};

