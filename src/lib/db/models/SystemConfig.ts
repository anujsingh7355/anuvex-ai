import mongoose, { Schema, type Document, type Model } from "mongoose";

export type AIProviderType =
  | "openai"
  | "gemini"
  | "anthropic"
  | "openai_compatible"
  | "ai_gateway";

export interface ISystemConfig extends Document {
  key: string;
  aiProvider: AIProviderType;
  aiModel: string;
  openaiBaseUrl: string;
  temperature: number;
  features: {
    voiceEnabled: boolean;
    cameraEnabled: boolean;
    motivationEnabled: boolean;
    memoryEnabled: boolean;
    signupEnabled: boolean;
  };
  privacy: {
    defaultRetentionDays: number;
    maxSavedCaptureSizeKb: number;
    requireExplicitVisualConsent: boolean;
    adminCannotReadPrivateChats: boolean;
  };
  updatedBy: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const SystemConfigSchema = new Schema<ISystemConfig>(
  {
    key: { type: String, unique: true, default: "global" },
    aiProvider: {
      type: String,
      enum: ["openai", "gemini", "anthropic", "openai_compatible", "ai_gateway"],
      default: "openai",
    },
    aiModel: { type: String, default: "gpt-4o-mini" },
    openaiBaseUrl: { type: String, default: "https://api.openai.com/v1" },
    temperature: { type: Number, default: 0.7, min: 0, max: 1.5 },
    features: {
      voiceEnabled: { type: Boolean, default: true },
      cameraEnabled: { type: Boolean, default: true },
      motivationEnabled: { type: Boolean, default: true },
      memoryEnabled: { type: Boolean, default: true },
      signupEnabled: { type: Boolean, default: true },
    },
    privacy: {
      defaultRetentionDays: { type: Number, default: 30, min: 1, max: 365 },
      maxSavedCaptureSizeKb: { type: Number, default: 1500, min: 100, max: 4096 },
      requireExplicitVisualConsent: { type: Boolean, default: true },
      adminCannotReadPrivateChats: { type: Boolean, default: true },
    },
    updatedBy: { type: String, default: null },
  },
  { timestamps: true }
);

export const SystemConfig: Model<ISystemConfig> =
  mongoose.models.SystemConfig ||
  mongoose.model<ISystemConfig>("SystemConfig", SystemConfigSchema);
