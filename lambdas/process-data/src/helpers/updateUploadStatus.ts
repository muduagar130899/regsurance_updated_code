/**
 * Helper functions for updating upload status in both PostgreSQL and MongoDB
 */
import { addDataToUploadCollection } from '@common-library';

export type UploadStatus = 'PROCESSING' | 'FAILED' | 'COMPLETED';

interface UpdateUploadStatusParams {
  documentKey: string;
  userID: number;
  status: UploadStatus;
  postgresModel: any;
  reason?: string;
}

/**
 * Update upload status in both PostgreSQL and MongoDB
 * @param params - Parameters including documentKey, userID, status, postgresModel, and optional reason
 * @returns Promise<void>
 */
export const updateUploadStatus = async (params: UpdateUploadStatusParams): Promise<void> => {
  const { documentKey, userID, status, postgresModel, reason } = params;

  try {
    // Update PostgreSQL status
    await postgresModel.update(
      { processing_status: status },
      { where: { key_name: documentKey } }
    );

    // Update MongoDB status
    await addDataToUploadCollection.updateOne(
      { userID: userID, documentKey: documentKey },
      { $set: { processingStatus: status } }
    );

    const reasonText = reason ? ` (${reason})` : '';
    console.log(`Marked upload as ${status} in both PostgreSQL and MongoDB with reason: ${reasonText}`);
  } catch (error) {
    console.error(`Error updating status to ${status}:`, error);
    throw error;
  }
};

/**
 * Mark upload as FAILED in both databases
 * This is a convenience wrapper around updateUploadStatus
 * @param documentKey - S3 document key
 * @param userID - User ID
 * @param postgresModel - Sequelize model for PostgreSQL
 * @param reason - Optional reason for the failure
 * @returns Promise<void>
 */
export const markUploadAsFailed = async (
  documentKey: string,
  userID: number,
  postgresModel: any,
  reason?: string
): Promise<void> => {
  return updateUploadStatus({
    documentKey,
    userID,
    status: 'FAILED',
    postgresModel,
    reason
  });
};
