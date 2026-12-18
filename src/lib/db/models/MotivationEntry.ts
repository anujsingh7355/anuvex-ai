import mongoose, { Schema, type Document, type Model } from "mongoose";

export const MOTIVATION_TOPICS = [
  "self_confidence",
  "discipline",
  "hard_work",
  "time_management",
  "learning_from_failure",
  "business_growth",
  "study_consistency",
  "career_development",
  "personal_responsibility",
] as const;

export type MotivationTopic = (typeof MOTIVATION_TOPICS)[number];

export interface IMotivationEntry extends Document {
  userId: mongoose.Types.ObjectId;
  date: string;
  topic: MotivationTopic;
  openingHook: string;
  message: string;
  practicalAction: string;
  affirmation: string;
  voiceScript: string;
  source: "ai" | "curated";
  isFavorite: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const MotivationEntrySchema = new Schema<IMotivationEntry>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    date: { type: String, required: true, index: true },
    topic: { type: String, enum: MOTIVATION_TOPICS, required: true },
    openingHook: { type: String, required: true },
    message: { type: String, required: true },
    practicalAction: { type: String, required: true },
    affirmation: { type: String, required: true },
    voiceScript: { type: String, required: true },
    source: { type: String, enum: ["ai", "curated"], default: "ai" },
    isFavorite: { type: Boolean, default: false },
  },
  { timestamps: true }
);

MotivationEntrySchema.index({ userId: 1, createdAt: -1 });

export const MotivationEntry: Model<IMotivationEntry> =
  mongoose.models.MotivationEntry ||
  mongoose.model<IMotivationEntry>("MotivationEntry", MotivationEntrySchema);
