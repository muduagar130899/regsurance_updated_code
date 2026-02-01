import { Request, Response, Router } from 'express';
import {
  downloadFileFromS3,
  deleteTempFile,
  parseExcelFile,
  sendDataCleanupConfirmation,
  sendErrorReportEmail,
  defineUploadToPostgres,
  defineUser,
  sequelize,
  addDataToUploadCollection
} from '@common-library';
import {
  createStructuredHeaderMapping,
  replaceHeaderValues,
  columnRowMapping,
  createErrorMappingFromProcessedData,
  convertJSONToExcelBuffer,
  markUploadAsFailed,
  updateUploadStatus
} from 'helpers';

const router = Router();

/**
 * Data Processing Route
 * Handles the cleaning, processing, and error reporting of JSON data
 */
router.post('/process-data-cleanup', async (req: Request, res: Response) => {
  let tempFilePath: string | null = null;
  let documentKey: string | undefined;
  let userID: number | undefined;
  let updatePostgresDBStatus: any;

  try {
    console.log('Received cleanup request:', req.body);
    const { documentKey: reqDocumentKey, userID: requestUserID } = req.body;
    documentKey = reqDocumentKey;
    const isSuperAdminRequest = req.headers['x-access-layer'] === 'SUPER_USER';

    if (!documentKey) {
      return res.status(400).json({ error: 'documentKey is required' });
    }

    console.log(`Received request for documentKey: ${documentKey}`);
    console.log(`Request userID: ${requestUserID}, Super admin: ${isSuperAdminRequest}`);

    // Initialize database connections and models
    updatePostgresDBStatus = defineUploadToPostgres(sequelize);
    const User = defineUser(sequelize);
    // Connections are initialized at service startup via initializeDBConnections()

    // Step 0: Get userID from PostgreSQL using documentKey
    console.log('Fetching userID from PostgreSQL...');
    const uploadRecord = await updatePostgresDBStatus.findOne({
      where: { key_name: documentKey },
      attributes: ['id', 'user_id']
    });

    if (!uploadRecord) {
      return res.status(404).json({ 
        error: 'User not found for triggered document key',
        success: false 
      });
    }

    const documentOwnerUserID = uploadRecord.getDataValue('user_id');
    console.log(`Found documentOwnerUserID: ${documentOwnerUserID} for documentKey: ${documentKey}`);

    // Security validation: Check if requestUserID matches documentOwnerUserID
    // Super admin requests bypass this check (they can trigger any file)
    if (!isSuperAdminRequest && requestUserID) {
      if (parseInt(String(requestUserID), 10) !== parseInt(String(documentOwnerUserID), 10)) {
        console.error(`Security violation: Request userID ${requestUserID} does not match document owner ${documentOwnerUserID}`);
        return res.status(403).json({ 
          error: 'Unauthorized: User ID does not match document owner',
          success: false 
        });
      }
    }

    userID = documentOwnerUserID;

    // Step 0.1: Get supplier email and name from User table
    console.log('Fetching supplier email and name from User table...');
    const userRecord = await (User as any).findOne({
      where: { id: userID },
      attributes: ['id', 'email', 'name']
    });

    if (!userRecord) {
      return res.status(404).json({ 
        error: 'User record not found for userID',
        success: false 
      });
    }

    const supplierEmail = userRecord.getDataValue('email');
    const supplierName = userRecord.getDataValue('name');
    console.log(`Found supplier email: ${supplierEmail} and name: ${supplierName} for userID: ${userID}`);

    // Step 1: Download file from S3.
    console.log('Downloading file from S3...'); 
    tempFilePath = await downloadFileFromS3(documentKey);
    console.log(`File downloaded to: ${tempFilePath}`);

    // Step 2: Parse Excel file.
    console.log('Parsing Excel file...');
    const { headers: rawHeaders, data } = parseExcelFile(tempFilePath);
    console.log(`Parsed ${data.length} rows...`);
    console.log(`Raw headers from Excel:`, rawHeaders);

    // Filter out blank headers (empty, null, or only whitespace/special characters)
    const isBlankHeader = (header: string | null | undefined): boolean => {
      if (!header) return true;
      const trimmed = String(header).trim();
      if (trimmed === '') return true;
      if (!/[a-zA-Z0-9]/.test(trimmed)) return true; // Only special characters, no alphanumeric
      return false;
    };
    
    const headers = rawHeaders.filter((header, index) => {
      if (isBlankHeader(header)) {
        console.log(`Skipping blank header at index ${index}: "${header}"`);
        // Also remove corresponding column data from all rows
        return false;
      }
      return true;
    });
    
    // Filter data columns to match filtered headers
    // All headers are lowercase (from parseExcelFile), and data objects use lowercase keys
    const filteredData = data.map(row => {
      const filteredRow: any = {};
      let headerIndex = 0;
      rawHeaders.forEach((rawHeader, rawIndex) => {
        if (!isBlankHeader(rawHeader)) {
          // Headers are already lowercase from parseExcelFile, and data keys are lowercase
          // Use lowercase header for both key and lookup
          const normalizedHeader = String(rawHeader).trim().toLowerCase();
          filteredRow[headers[headerIndex]] = row[normalizedHeader];
          headerIndex++;
        }
      });
      return filteredRow;
    });

    // Step 3: Create structured header mapping (matches refined names to backend fields).
    console.log('Creating structured header mapping...');
    const structuredHeaderMapping = createStructuredHeaderMapping(headers);
    
    // Step 4: Get standardized headers (refined names that were uploaded, converted to lowercase).
    console.log('Getting standardized headers (refined names)...');
    const standardizedHeaders = replaceHeaderValues(headers, {});
    
    // Convert headers to lowercase for storage (frontend will match and display beautified names)
    const lowercaseHeaders = headers.map(h => String(h).trim().toLowerCase());

    // Step 5: Cleanup & Process data row by row.
    console.log('Processing data row by row...');
    const processedData = await columnRowMapping({
      data: filteredData,
      structuredMapping: structuredHeaderMapping
    });

    // Step 6: Store processed data in MongoDB
    console.log('Storing processed data in MongoDB...');
    const uploadData = {
      userID,
      documentKey,
      processingStatus: 'PROCESSING' as const,
      headers: {
        headersMapped: Object.keys(structuredHeaderMapping).length,
        original: lowercaseHeaders, // Store filtered headers in lowercase (refined names, no blanks)
        standardizedHeaders: standardizedHeaders, // Already lowercase from replaceHeaderValues
        structuredMapping: structuredHeaderMapping
      },
      processedData: {
        recordsProcessed: filteredData.length,
        original: filteredData, // Store filtered data (columns with blank headers removed)
        processed: processedData
      }
    };

    // Step 6.1: Store data in MongoDB with versioning by user
    const existingByUser = await addDataToUploadCollection.findOne({ userID });
    if (existingByUser) {
      const { Versions } = await import('@common-library');
      const lastVersion = await Versions.findOne({ uploadId: (existingByUser as any)._id }).sort({ version: -1 });
      const nextVersion = lastVersion ? (lastVersion.version + 1) : 1;

      await Versions.create({
        userID,
        version: nextVersion,
        uploadId: (existingByUser as any)._id,
        previousVersionId: lastVersion ? lastVersion._id : undefined,
        previousDocumentKey: (existingByUser as any).documentKey,
        newDocumentKey: documentKey,
        postgresUploadId: uploadRecord.getDataValue('id'),
        snapshot: existingByUser.toObject()
      });

      await addDataToUploadCollection.updateOne({ _id: (existingByUser as any)._id }, { $set: uploadData });
      console.log('Existing upload for user updated; previous version archived');
    } else {
      await addDataToUploadCollection.create(uploadData);
      console.log('Data stored successfully in MongoDB');
    }

    // Step 7: Create error mapping from processed data (using uploadData we just created)
    console.log('Creating error mapping from processed data...');
    const errors = await createErrorMappingFromProcessedData(uploadData);
    console.log(`Found ${errors.length} validation errors from processed data`);

    // Step 8: Send email and update status to COMPLETED
    try {
      if (errors.length > 0) {
        // Errors found - send error report email
        console.log('Validation errors found, sending error report email...');
        const excelBuffer = await convertJSONToExcelBuffer(errors);

        await sendErrorReportEmail({
          toEmail: supplierEmail,
          excelBuffer,
          recipientName: supplierName
        });
      } else {
        // No errors - send data cleanup confirmation email
        console.log('No errors found, sending cleanup completion email...');
        await sendDataCleanupConfirmation(
          supplierEmail,
          filteredData.length
        );
      }

      // Update status to COMPLETED in both databases (after email is sent)
      if (documentKey && userID && updatePostgresDBStatus) {
        await updateUploadStatus({
          documentKey,
          userID,
          status: 'COMPLETED',
          postgresModel: updatePostgresDBStatus
        });
      }

      console.log('Data processing completed successfully');
 
      return res.status(200).json({
        status: 'COMPLETED',
        message: errors.length > 0 
          ? 'Data processing completed with errors. Error report sent via email.'
          : 'Data processing completed successfully. Confirmation email sent.',
        errorsFound: errors.length,
      });
    } catch (emailError) {
      // If email sending fails, mark as FAILED
      console.error('Error sending email:', emailError);
      if (documentKey && userID && updatePostgresDBStatus) {
        await markUploadAsFailed(documentKey, userID, updatePostgresDBStatus, 'email error');
      }
      
      throw emailError; // Re-throw to be caught by outer catch
    }

  } catch (error: unknown) {
    console.error('Error in data cleanup route:', error);
    
    // Mark as FAILED in both databases if we have documentKey and userID
    if (documentKey && userID && updatePostgresDBStatus) {
      try {
        await markUploadAsFailed(documentKey, userID, updatePostgresDBStatus, 'processing error');
      } catch (updateError) {
        console.error('Error updating status to FAILED:', updateError);
      }
    }
    
    return res.status(500).json({
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'An unknown error occurred',
      success: false
    });
  } finally {
    if (tempFilePath) {
      deleteTempFile(tempFilePath);
    }
  }
});

export default router;
