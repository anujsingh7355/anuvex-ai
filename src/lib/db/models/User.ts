import mongoose, { Schema, type Document, type Model } from "mongoose";

export type PreferredLanguage = "en" | "hi" | "hinglish";
export type UserRole = "user" | "admin";

export interface IUserProfile {
  preferredLanguage: PreferredLanguage;
  timezone: string;
  occupation: string;
  mainGoals: string[];
  workSchedule: string;
  importantProjects: string[];
  wakeTime: string;
  sleepTime: string;
  availableHoursPerDay: number;
  onboardingCompleted: boolean;
}

export interface IVoicePreferences {
  enabled: boolean;
  preferredVoiceLang: "en-IN" | "hi-IN" | "en-US";
  speechRate: number;
  autoSpeakResponses: boolean;
}

export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  status: "active" | "suspended";
  profile: IUserProfile;
  voicePreferences: IVoicePreferences;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["user", "admin"], default: "user", index: true },
    status: { type: String, enum: ["active", "suspended"], default: "active" },
    profile: {
      preferredLanguage: {
        type: String,
        enum: ["en", "hi", "hinglish"],
        default: "hinglish",
      },
      timezone: { type: String, default: "Asia/Kolkata" },
      occupation: { type: String, default: "" },
      mainGoals: { type: [String], default: [] },
      workSchedule: { type: String, default: "09:00 - 18:00" },
      importantProjects: { type: [String], default: [] },
      wakeTime: { type: String, default: "06:30" },
      sleepTime: { type: String, default: "23:00" },
      availableHoursPerDay: { type: Number, default: 8, min: 1, max: 18 },
      onboardingCompleted: { type: Boolean, default: false },
    },
    voicePreferences: {
      enabled: { type: Boolean, default: true },
      preferredVoiceLang: {
        type: String,
        enum: ["en-IN", "hi-IN", "en-US"],
        default: "hi-IN",
      },
      speechRate: { type: Number, default: 1.0, min: 0.5, max: 2.0 },
      autoSpeakResponses: { type: Boolean, default: false },
    },
    lastLoginAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>("User", UserSchema);
