import mongoose, { Schema, type Model } from "mongoose";

export interface IUsageMetric {
  userId: string | null;
  endpoint: string;
  provider: string;
  aiModel: string;
  status: "success" | "error" | "unconfigured";
  latencyMs: number;
  errorMessage: string;
  createdAt: Date;
}

const UsageMetricSchema = new Schema<IUsageMetric>(
  {
    userId: { type: String, default: null, index: true },
    endpoint: { type: String, required: true },
    provider: { type: String, required: true },
    aiModel: { type: String, required: true },
    status: {
      type: String,
      enum: ["success", "error", "unconfigured"],
      required: true,
      index: true,
    },
    latencyMs: { type: Number, default: 0 },
    errorMessage: { type: String, default: "" },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

UsageMetricSchema.index({ createdAt: -1 });

export const UsageMetric: Model<IUsageMetric> =
  mongoose.models.UsageMetric ||
  mongoose.model<IUsageMetric>("UsageMetric", UsageMetricSchema);
