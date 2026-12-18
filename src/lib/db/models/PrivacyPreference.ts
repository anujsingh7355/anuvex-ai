import mongoose, { Schema, type Document, type Model } from "mongoose";
import { MEMORY_CATEGORIES } from "./Memory";

export interface IPrivacyPreference extends Document {
  userId: mongoose.Types.ObjectId;
  memoryEnabled: boolean;
  allowedMemoryCategories: string[];
  cameraPermissionStatus: "not_requested" | "granted" | "denied" | "revoked";
  microphonePermissionStatus: "not_requested" | "granted" | "denied" | "revoked";
  allowPhotoSaving: boolean;
  allowVisualAiUpload: boolean;
  allowVoiceAiProcessing: boolean;
  retentionDays: number;
  reminderPreferences: {
    enabled: boolean;
    dailyMorningTime: string;
    dailyEveningReviewTime: string;
    browserNotifications: boolean;
  };
  createdAt: Date;
  updatedAt: Date;
}

const PrivacyPreferenceSchema = new Schema<IPrivacyPreference>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    memoryEnabled: { type: Boolean, default: true },
    allowedMemoryCategories: {
      type: [String],
      default: [...MEMORY_CATEGORIES],
    },
    cameraPermissionStatus: {
      type: String,
      enum: ["not_requested", "granted", "denied", "revoked"],
      default: "not_requested",
    },
    microphonePermissionStatus: {
      type: String,
      enum: ["not_requested", "granted", "denied", "revoked"],
      default: "not_requested",
    },
    allowPhotoSaving: { type: Boolean, default: false },
    allowVisualAiUpload: { type: Boolean, default: false },
    allowVoiceAiProcessing: { type: Boolean, default: false },
    retentionDays: { type: Number, default: 30, min: 1, max: 365 },
    reminderPreferences: {
      enabled: { type: Boolean, default: true },
      dailyMorningTime: { type: String, default: "07:30" },
      dailyEveningReviewTime: { type: String, default: "21:00" },
      browserNotifications: { type: Boolean, default: false },
    },
  },
  { timestamps: true }
);

export const PrivacyPreference: Model<IPrivacyPreference> =
  mongoose.models.PrivacyPreference ||
  mongoose.model<IPrivacyPreference>("PrivacyPreference", PrivacyPreferenceSchema);
