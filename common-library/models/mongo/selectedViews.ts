import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ISelectedView extends Document {
  userID: number;
  uploadId: mongoose.Types.ObjectId; // Reference to Upload document _id
  singleSKUSelectedColumns?: string[]; // Array of standardized header names for single SKU view
  multipleSKUSelectedColumns?: string[]; // Array of standardized header names for multiple SKU view
  downloadExtractColumns?: string[]; // Array of standardized header names for download full extract view
  createdAt: Date;
  updatedAt: Date;
}

const selectedViewSchema = new Schema<ISelectedView>({
  userID: { type: Number, required: true, index: true },
  uploadId: { type: Schema.Types.ObjectId, ref: 'Upload', required: true, index: true },
  singleSKUSelectedColumns: { type: [String], default: [] },
  multipleSKUSelectedColumns: { type: [String], default: [] },
  downloadExtractColumns: { type: [String], default: [] }
}, { timestamps: true });

// Compound index for efficient querying - one view per upload per user
selectedViewSchema.index({ userID: 1, uploadId: 1 }, { unique: true });

const SelectedView: Model<ISelectedView> = mongoose.models.SelectedView || mongoose.model<ISelectedView>('SelectedView', selectedViewSchema);

export default SelectedView;
