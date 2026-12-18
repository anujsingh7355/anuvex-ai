import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface ITask extends Document {
  userId: mongoose.Types.ObjectId;
  title: string;
  description: string;
  category: "work" | "study" | "business" | "health" | "personal" | "skill";
  priority: "high" | "medium" | "low";
  status: "pending" | "in_progress" | "completed" | "postponed";
  dueDate: Date | null;
  reminderAt: Date | null;
  reminderSent: boolean;
  scheduledTimeBlock: {
    date: string;
    startTime: string;
    endTime: string;
  } | null;
  goalId: mongoose.Types.ObjectId | null;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const TaskSchema = new Schema<ITask>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, default: "", maxlength: 1500 },
    category: {
      type: String,
      enum: ["work", "study", "business", "health", "personal", "skill"],
      default: "work",
    },
    priority: {
      type: String,
      enum: ["high", "medium", "low"],
      default: "medium",
      index: true,
    },
    status: {
      type: String,
      enum: ["pending", "in_progress", "completed", "postponed"],
      default: "pending",
      index: true,
    },
    dueDate: { type: Date, default: null },
    reminderAt: { type: Date, default: null },
    reminderSent: { type: Boolean, default: false },
    scheduledTimeBlock: {
      type: {
        date: { type: String, required: true },
        startTime: { type: String, required: true },
        endTime: { type: String, required: true },
      },
      default: null,
      _id: false,
    },
    goalId: { type: Schema.Types.ObjectId, ref: "Goal", default: null },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

TaskSchema.index({ userId: 1, status: 1, dueDate: 1 });

export const Task: Model<ITask> =
  mongoose.models.Task || mongoose.model<ITask>("Task", TaskSchema);
