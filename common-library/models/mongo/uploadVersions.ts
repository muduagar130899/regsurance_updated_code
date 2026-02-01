import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IUploadVersion extends Document {
  userID: number;
  version: number;
  uploadId: mongoose.Types.ObjectId; // Stable Upload document _id
  previousVersionId?: mongoose.Types.ObjectId; // Link to previous version in chain
  previousDocumentKey?: string;
  newDocumentKey?: string;
  postgresUploadId?: number;
  snapshot: any;
  createdAt: Date;
  updatedAt: Date;
}

const versionSchema = new Schema<IUploadVersion>({
  userID: { type: Number, required: true, index: true },
  version: { type: Number, required: true },
  uploadId: { type: Schema.Types.ObjectId, ref: 'Upload', required: true, index: true },
  previousVersionId: { type: Schema.Types.ObjectId, ref: 'Versions' },
  previousDocumentKey: { type: String },
  newDocumentKey: { type: String },
  postgresUploadId: { type: Number },
  snapshot: { type: Schema.Types.Mixed, required: true }
}, { timestamps: true });

versionSchema.index({ uploadId: 1, version: -1 });

const Versions: Model<IUploadVersion> = mongoose.models.Versions || mongoose.model<IUploadVersion>('Versions', versionSchema);

export default Versions;
