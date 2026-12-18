import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface ISavedCapture extends Document {
  userId: mongoose.Types.ObjectId;
  label: string;
  mimeType: string;
  imageDataUrl: string;
  analysisSummary: string;
  sizeBytes: number;
  createdAt: Date;
  updatedAt: Date;
}

const SavedCaptureSchema = new Schema<ISavedCapture>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    label: { type: String, default: "Captured image", trim: true, maxlength: 140 },
    mimeType: { type: String, default: "image/jpeg" },
    imageDataUrl: { type: String, required: true },
    analysisSummary: { type: String, default: "" },
    sizeBytes: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const SavedCapture: Model<ISavedCapture> =
  mongoose.models.SavedCapture ||
  mongoose.model<ISavedCapture>("SavedCapture", SavedCaptureSchema);
