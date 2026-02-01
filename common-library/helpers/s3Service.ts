import { S3Client, GetObjectCommand, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import fs from 'fs';
import path from 'path';
import { GLOBAL_ENV } from '../config/env';

// Configure AWS S3 Client
const s3Client = new S3Client({
    credentials: {
        accessKeyId: GLOBAL_ENV.AWS.ACCESS_KEY_ID || '',
        secretAccessKey: GLOBAL_ENV.AWS.SECRET_ACCESS_KEY || '',
    },
    region: GLOBAL_ENV.AWS.REGION || ''
});

export const uploadFileToS3 = async (
    fileBuffer: Buffer,
    fileName: string,
    mimeType: string,
    metadata?: Record<string, string>
) => {
    try {
        const hrtime = process.hrtime.bigint(); // Get high-resolution time in nanoseconds
        const fileExtension = fileName.split('.').pop();

        const key = `${hrtime}.${fileExtension}`;

        const command = new PutObjectCommand({
            Bucket: GLOBAL_ENV.AWS.S3_BUCKET_NAME,
            Key: key,
            Body: fileBuffer,
            ContentType: mimeType,
            ACL: 'private', // or 'public-read' if you want the file to be publicly accessible
            Metadata: metadata
        });

        await s3Client.send(command);

        return {
            success: true,
            url: `https://${GLOBAL_ENV.AWS.S3_BUCKET_NAME}.s3.${GLOBAL_ENV.AWS.REGION}.amazonaws.com/${key}`,
            key: key,
            bucket: GLOBAL_ENV.AWS.S3_BUCKET_NAME
        };
    } catch (error: unknown) {
        console.error('S3 upload error:', error);
        const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
        throw {
            success: false,
            error: 'Failed to upload file to S3',
            details: errorMessage
        };
    }
};

export const downloadFileFromS3 = async (key: string): Promise<string> => {
    try {
        const bucketName = GLOBAL_ENV.AWS.S3_BUCKET_NAME;
        if (!bucketName) {
            throw new Error('AWS_S3_BUCKET_NAME environment variable is not set');
        }

        const command = new GetObjectCommand({
            Bucket: bucketName,
            Key: key
        });

        const result = await s3Client.send(command);
        
        // Create temp file path
        const tempFilePath = `.tmp/temp-${Date.now()}-${key}`;
        
        // Ensure uploads directory exists
        const uploadsDir = path.dirname(tempFilePath);
        if (!fs.existsSync(uploadsDir)) {
            fs.mkdirSync(uploadsDir, { recursive: true });
        }
        
        // Convert stream to buffer and write file to temp location
        const chunks: Uint8Array[] = [];
        const stream = result.Body as NodeJS.ReadableStream;
        
        for await (const chunk of stream) {
            chunks.push(chunk as Buffer);
        }
        
        const buffer = Buffer.concat(chunks);
        fs.writeFileSync(tempFilePath, buffer);
        
        return tempFilePath;
    } catch (error: unknown) {
        console.error('S3 download error:', error);
        const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
        throw {
            success: false,
            error: 'Failed to download file from S3',
            details: errorMessage
        };
    }
};

export const deleteFileFromS3 = async (key: string) => {
    try {
        const command = new DeleteObjectCommand({
            Bucket: GLOBAL_ENV.AWS.S3_BUCKET_NAME,
            Key: key
        });

        await s3Client.send(command);

        return {
            success: true,
            message: 'File deleted successfully'
        };
    } catch (error: unknown) {
        console.error('S3 delete error:', error);
        const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
        throw {
            success: false,
            error: 'Failed to delete file from S3',
            details: errorMessage
        };
    }
};

export const deleteTempFile = (filePath: string): void => {
    try {
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
            console.log(`Temp file deleted: ${filePath}`);
        }
    } catch (error) {
        console.error('Error deleting temp file:', error);
    }
};
