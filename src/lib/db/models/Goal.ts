import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface IMilestone {
  id: string;
  title: string;
  completed: boolean;
  targetDate: Date | null;
}

export interface IGoal extends Document {
  userId: mongoose.Types.ObjectId;
  title: string;
  description: string;
  timeframe: "daily" | "weekly" | "monthly" | "long_term";
  category: "business" | "study" | "career" | "health" | "personal";
  targetDate: Date | null;
  progress: number;
  status: "active" | "completed" | "paused";
  streak: {
    current: number;
    best: number;
    lastCheckInDate: string | null;
  };
  milestones: IMilestone[];
  aiNextStep: string;
  createdAt: Date;
  updatedAt: Date;
}

const MilestoneSchema = new Schema<IMilestone>(
  {
    id: { type: String, required: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    completed: { type: Boolean, default: false },
    targetDate: { type: Date, default: null },
  },
  { _id: false }
);

const GoalSchema = new Schema<IGoal>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, default: "", maxlength: 1500 },
    timeframe: {
      type: String,
      enum: ["daily", "weekly", "monthly", "long_term"],
      default: "monthly",
      index: true,
    },
    category: {
      type: String,
      enum: ["business", "study", "career", "health", "personal"],
      default: "career",
    },
    targetDate: { type: Date, default: null },
    progress: { type: Number, default: 0, min: 0, max: 100 },
    status: {
      type: String,
      enum: ["active", "completed", "paused"],
      default: "active",
      index: true,
    },
    streak: {
      current: { type: Number, default: 0, min: 0 },
      best: { type: Number, default: 0, min: 0 },
      lastCheckInDate: { type: String, default: null },
    },
    milestones: { type: [MilestoneSchema], default: [] },
    aiNextStep: { type: String, default: "" },
  },
  { timestamps: true }
);

export const Goal: Model<IGoal> =
  mongoose.models.Goal || mongoose.model<IGoal>("Goal", GoalSchema);
