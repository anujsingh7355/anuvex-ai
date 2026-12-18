import mongoose, { Schema, type Document, type Model } from "mongoose";

export const MEMORY_CATEGORIES = [
  "language",
  "goals",
  "work_preferences",
  "ongoing_projects",
  "planning_preferences",
  "general",
] as const;

export type MemoryCategory = (typeof MEMORY_CATEGORIES)[number];

export interface IMemory extends Document {
  userId: mongoose.Types.ObjectId;
  category: MemoryCategory;
  key: string;
  value: string;
  approvedByUser: boolean;
  source: "user" | "assistant_approved";
  createdAt: Date;
  updatedAt: Date;
}

const MemorySchema = new Schema<IMemory>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    category: { type: String, enum: MEMORY_CATEGORIES, required: true, index: true },
    key: { type: String, required: true, trim: true, maxlength: 120 },
    value: { type: String, required: true, trim: true, maxlength: 1000 },
    approvedByUser: { type: Boolean, default: true },
    source: {
      type: String,
      enum: ["user", "assistant_approved"],
      default: "user",
    },
  },
  { timestamps: true }
);

MemorySchema.index({ userId: 1, category: 1 });

export const Memory: Model<IMemory> =
  mongoose.models.Memory || mongoose.model<IMemory>("Memory", MemorySchema);
