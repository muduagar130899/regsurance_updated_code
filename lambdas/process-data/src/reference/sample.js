import { createSpellChecker, cleanJson } from '../helpers/cleanJSON.js';
import { promisify } from 'util';
import dictionary from 'dictionary-en-us';

const loadDictionary = promisify(dictionary);

/**
 * Data Cleaner Lambda
 * Responsible for data cleaning, file processing, and database operations
 * This contains all the logic that was previously in the main upload function
 */
export const handler = async (event) => {
  try {
    const { 
      newData, 
      newHeaders, 
      userId, 
      s3UploadResult, 
      fileInfo,
      existingFile // Pass existing file data if available
    } = event;

    if (!newData || !newHeaders || !userId || !s3UploadResult) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: 'Missing required parameters' })
      };
    }

    // Load dictionary and create spell checker
    const dict = await loadDictionary();
    const correctWord = createSpellChecker(dict);

    // Clean all columns/values robustly (hybrid correction everywhere)
    const cleanedDataObj = cleanJson({ excelData: newData }, correctWord);
    const cleanedData = cleanedDataObj.excelData;

    let processedData = cleanedData;
    let changes = [];
    let isUpdate = false;
    let mergedColumns = newHeaders;

    // If existing file, perform merge operations
    if (existingFile) {
      // Merge columns (add new columns, keep all old columns)
      let oldColumns = Array.isArray(existingFile.columns) ? existingFile.columns : [];
      mergedColumns = Array.from(new Set([...oldColumns, ...newHeaders]));

      // Build composite key index for old data
      const oldData = Array.isArray(existingFile.excelData) ? existingFile.excelData : [];
      
      // Define the composite key columns as per user request
      const keyColumns = [
        mergedColumns.find((col) => col.trim().toLowerCase() === "sku code") || "sku code",
        mergedColumns.find((col) => col.trim().toLowerCase() === "product name") || "PRODUCT NAME",
        mergedColumns.find((col) => col.trim().toLowerCase() === "associated packaging assembly number") || "Associated Packaging Assembly Number",
      ];

      function makeKey(row) {
        return keyColumns
          .map((col) => (row[col] || "").toString().trim().toLowerCase())
          .join("||");
      }

      // Build composite key index for old data
      const oldKeyMap = {};
      oldData.forEach((row) => {
        if (row) {
          oldKeyMap[makeKey(row)] = row;
        }
      });

      // Build composite key index for new data
      const newKeyMap = {};
      cleanedData.forEach((row) => {
        if (row) {
          newKeyMap[makeKey(row)] = row;
        }
      });

      // Build a map for fast lookup of updatedData rows by composite key
      let updatedData = oldData.map((row) => ({ ...row }));
      const updatedDataKeyMap = {};
      updatedData.forEach((row) => {
        updatedDataKeyMap[makeKey(row)] = row;
      });

      // Update existing records and add new records
      for (const key in newKeyMap) {
        const newRow = newKeyMap[key];
        if (updatedDataKeyMap[key]) {
          // Compare and update only changed fields, but also ensure all columns are present
          let targetRow = updatedDataKeyMap[key];
          let rowChanged = false;
          for (const col of mergedColumns) {
            const oldVal = targetRow[col] || "";
            const newVal = newRow[col] || "";
            if (oldVal !== newVal) {
              const skuCode = key.split("||")[0] || null;
              changes.push({
                column: col,
                compositeKey: key,
                oldValue: oldVal,
                newValue: newVal,
                skuCode,
              });
              targetRow[col] = newVal;
              rowChanged = true;
            } else if (!(col in targetRow)) {
              // If the column is new, add it to the row (even if value is empty string)
              targetRow[col] = newVal;
              rowChanged = true;
            }
          }
        } else {
          // New record, add as new row
          let newRowObj = {};
          for (const col of mergedColumns) {
            newRowObj[col] = newRow[col] || "";
          }
          updatedData.push(newRowObj);
          const skuCode = key.split("||")[0] || null;
          changes.push({
            column: "NEW_ROW",
            compositeKey: key,
            oldValue: null,
            newValue: newRowObj,
            skuCode,
          });
          updatedDataKeyMap[key] = newRowObj;
        }
      }

      // Ensure all records (old and new) have all columns
      updatedData = updatedData.map((row) => {
        let updatedRow = { ...row };
        for (const col of mergedColumns) {
          if (!(col in updatedRow)) {
            updatedRow[col] = "";
          }
        }
        return updatedRow;
      });

      processedData = updatedData;
      isUpdate = true;
    }

    // Prepare updated SKU codes if any records were updated
    let updatedSkuCodes = [];
    if (changes.length > 0) {
      updatedSkuCodes = changes
        .filter((c) => c.column !== "NEW_ROW")
        .map((c) => {
          if (c.compositeKey) {
            return c.compositeKey.split("||")[0];
          }
          return c.skuCode || "";
        })
        .filter((sku) => sku)
        .map((sku) => sku.toUpperCase());
      updatedSkuCodes = Array.from(new Set(updatedSkuCodes));
    }

    let message = "";
    if (updatedSkuCodes.length > 0) {
      message = `Updated records for SKU(s): ${updatedSkuCodes.join(", ")}`;
    }

    return {
      statusCode: 200,
      body: JSON.stringify({
        success: true,
        processedData,
        mergedColumns,
        changes,
        isUpdate,
        updatedSkuCodes,
        message,
        history: changes.length > 0 ? changes : null
      })
    };

  } catch (error) {
    console.error('Error in data-cleaner lambda:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ 
        error: 'Internal server error',
        details: error.message 
      })
    };
  }
};