import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface IPlanBlock {
  id: string;
  startTime: string;
  endTime: string;
  title: string;
  category:
    | "priority"
    | "work"
    | "study"
    | "break"
    | "meal"
    | "business"
    | "skill"
    | "review";
  completed: boolean;
  notes?: string;
}

export interface IDailyPlan extends Document {
  userId: mongoose.Types.ObjectId;
  date: string; // YYYY-MM-DD
  topThreePriorities: string[];
  blocks: IPlanBlock[];
  endOfDayReview: {
    wins: string;
    blockers: string;
    moodScore: number | null;
    reflection: string;
    completedAt: Date | null;
  };
  generatedBy: "ai" | "manual";
  createdAt: Date;
  updatedAt: Date;
}

const PlanBlockSchema = new Schema<IPlanBlock>(
  {
    id: { type: String, required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    category: {
      type: String,
      enum: [
        "priority",
        "work",
        "study",
        "break",
        "meal",
        "business",
        "skill",
        "review",
      ],
      default: "work",
    },
    completed: { type: Boolean, default: false },
    notes: { type: String, default: "" },
  },
  { _id: false }
);

const DailyPlanSchema = new Schema<IDailyPlan>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    date: { type: String, required: true },
    topThreePriorities: { type: [String], default: [] },
    blocks: { type: [PlanBlockSchema], default: [] },
    endOfDayReview: {
      wins: { type: String, default: "" },
      blockers: { type: String, default: "" },
      moodScore: { type: Number, default: null, min: 1, max: 10 },
      reflection: { type: String, default: "" },
      completedAt: { type: Date, default: null },
    },
    generatedBy: { type: String, enum: ["ai", "manual"], default: "ai" },
  },
  { timestamps: true }
);

DailyPlanSchema.index({ userId: 1, date: 1 }, { unique: true });

export const DailyPlan: Model<IDailyPlan> =
  mongoose.models.DailyPlan || mongoose.model<IDailyPlan>("DailyPlan", DailyPlanSchema);
