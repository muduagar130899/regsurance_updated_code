import mongoose, { Schema, model, Document, Model } from 'mongoose';

export interface IUploadToMongo extends Document {
  userID: number;
  documentKey: string;
  processingStatus: 'PROCESSING' | 'FAILED' | 'COMPLETED';
  headers: {
    headersMapped: number;
    original: string[];
    standardizedHeaders: string[];
    structuredMapping: Record<string, {
      original: string;
      refined: string;
    }>;
  };
  processedData: {
    recordsProcessed: number;
    original: any[];
    processed: {
      processed: boolean;
      data: any[];
      totalRows: number;
      totalInfo: number;
      totalWarnings: number;
      totalErrors: number;
    };
  };
  createdAt: Date;
  updatedAt: Date;
}

const uploadSchema = new Schema<IUploadToMongo>({
  userID: {
    type: Number,
    required: true,
    index: true
  },
  documentKey: {
    type: String,
    required: true,
    index: true
  },
  processingStatus: {
    type: String,
    enum: ['PROCESSING', 'FAILED', 'COMPLETED'],
    default: 'PROCESSING'
  },
  headers: {
    headersMapped: Number,
    original: [String],
    standardizedHeaders: [String],
    structuredMapping: Schema.Types.Mixed
  },
  processedData: {
    recordsProcessed: Number,
    original: Schema.Types.Mixed,
    processed: {
      processed: Boolean,
      data: Schema.Types.Mixed,
      totalRows: Number,
      totalInfo: Number,
      totalWarnings: Number,
      totalErrors: Number
    }
  }
}, {
  timestamps: true
});

// Compound index for efficient querying
uploadSchema.index({ userID: 1, documentKey: 1 });
uploadSchema.index({ 'processedData.processed.data.product_sku': 1 });

// Check if model already exists to prevent overwrite errors during hot reloading
const addDataToUploadCollection: Model<IUploadToMongo> = mongoose.models.Upload || model<IUploadToMongo>('Upload', uploadSchema);

// View/alias for easier importing
export { addDataToUploadCollection };
export const dataUploadedToCollection = addDataToUploadCollection;
