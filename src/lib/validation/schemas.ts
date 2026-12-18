import { z } from "zod";
import { MEMORY_CATEGORIES } from "@/lib/db/models/Memory";
import { MOTIVATION_TOPICS } from "@/lib/db/models/MotivationEntry";

export const signupSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().trim().email("Valid email is required").toLowerCase(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128),
  preferredLanguage: z.enum(["en", "hi", "hinglish"]).default("hinglish"),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Valid email is required").toLowerCase(),
  password: z.string().min(1, "Password is required"),
});

export const taskCreateSchema = z.object({
  title: z.string().trim().min(1, "Task title is required").max(200),
  description: z.string().trim().max(1500).optional().default(""),
  category: z
    .enum(["work", "study", "business", "health", "personal", "skill"])
    .optional()
    .default("work"),
  priority: z.enum(["high", "medium", "low"]).optional().default("medium"),
  status: z
    .enum(["pending", "in_progress", "completed", "postponed"])
    .optional()
    .default("pending"),
  dueDate: z.string().datetime().nullable().optional(),
  reminderAt: z.string().datetime().nullable().optional(),
  goalId: z.string().nullable().optional(),
  scheduledTimeBlock: z
    .object({
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      startTime: z.string().regex(/^\d{2}:\d{2}$/),
      endTime: z.string().regex(/^\d{2}:\d{2}$/),
    })
    .nullable()
    .optional(),
});

export const taskUpdateSchema = taskCreateSchema.partial().extend({
  reminderSent: z.boolean().optional(),
});

export const goalCreateSchema = z.object({
  title: z.string().trim().min(1, "Goal title is required").max(200),
  description: z.string().trim().max(1500).optional().default(""),
  timeframe: z
    .enum(["daily", "weekly", "monthly", "long_term"])
    .optional()
    .default("monthly"),
  category: z
    .enum(["business", "study", "career", "health", "personal"])
    .optional()
    .default("career"),
  targetDate: z.string().nullable().optional(),
  progress: z.number().min(0).max(100).optional().default(0),
  status: z.enum(["active", "completed", "paused"]).optional().default("active"),
  milestones: z
    .array(
      z.object({
        id: z.string().min(1),
        title: z.string().trim().min(1).max(200),
        completed: z.boolean().default(false),
        targetDate: z.string().nullable().optional(),
      })
    )
    .optional()
    .default([]),
});

export const goalUpdateSchema = goalCreateSchema.partial().extend({
  checkInToday: z.boolean().optional(),
});

export const memoryCreateSchema = z.object({
  category: z.enum(MEMORY_CATEGORIES),
  key: z.string().trim().min(1, "Key is required").max(120),
  value: z.string().trim().min(1, "Value is required").max(1000),
  approvedByUser: z.boolean().optional().default(true),
  source: z.enum(["user", "assistant_approved"]).optional().default("user"),
});

export const memoryUpdateSchema = z.object({
  category: z.enum(MEMORY_CATEGORIES).optional(),
  key: z.string().trim().min(1).max(120).optional(),
  value: z.string().trim().min(1).max(1000).optional(),
});

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  profile: z
    .object({
      preferredLanguage: z.enum(["en", "hi", "hinglish"]).optional(),
      timezone: z.string().trim().min(1).max(80).optional(),
      occupation: z.string().trim().max(120).optional(),
      mainGoals: z.array(z.string().trim().max(200)).max(15).optional(),
      workSchedule: z.string().trim().max(120).optional(),
      importantProjects: z.array(z.string().trim().max(200)).max(15).optional(),
      wakeTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
      sleepTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
      availableHoursPerDay: z.number().min(1).max(18).optional(),
      onboardingCompleted: z.boolean().optional(),
    })
    .optional(),
  voicePreferences: z
    .object({
      enabled: z.boolean().optional(),
      preferredVoiceLang: z.enum(["en-IN", "hi-IN", "en-US"]).optional(),
      speechRate: z.number().min(0.5).max(2.0).optional(),
      autoSpeakResponses: z.boolean().optional(),
    })
    .optional(),
});

export const privacyUpdateSchema = z.object({
  memoryEnabled: z.boolean().optional(),
  allowedMemoryCategories: z.array(z.enum(MEMORY_CATEGORIES)).optional(),
  cameraPermissionStatus: z
    .enum(["not_requested", "granted", "denied", "revoked"])
    .optional(),
  microphonePermissionStatus: z
    .enum(["not_requested", "granted", "denied", "revoked"])
    .optional(),
  allowPhotoSaving: z.boolean().optional(),
  allowVisualAiUpload: z.boolean().optional(),
  allowVoiceAiProcessing: z.boolean().optional(),
  retentionDays: z.number().int().min(1).max(365).optional(),
  reminderPreferences: z
    .object({
      enabled: z.boolean().optional(),
      dailyMorningTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
      dailyEveningReviewTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
      browserNotifications: z.boolean().optional(),
    })
    .optional(),
});

export const plannerGenerateSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  mainGoals: z.array(z.string().trim().max(200)).optional(),
  workSchedule: z.string().trim().max(200).optional(),
  importantProjects: z.array(z.string().trim().max(200)).optional(),
  wakeTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  sleepTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  availableHours: z.number().min(1).max(18).optional(),
  priorityTasks: z.array(z.string().trim().max(200)).optional(),
  focusNotes: z.string().trim().max(500).optional(),
});

export const motivationRequestSchema = z.object({
  topic: z.enum(MOTIVATION_TOPICS).optional(),
  goalContext: z.string().trim().max(300).optional(),
});

export const chatRequestSchema = z.object({
  conversationId: z.string().optional(),
  message: z.string().trim().min(1, "Message is required").max(8000),
  language: z.enum(["en", "hi", "hinglish"]).optional(),
  voiceCommand: z.boolean().optional().default(false),
});

export const adminConfigUpdateSchema = z.object({
  aiProvider: z
    .enum(["openai", "gemini", "anthropic", "openai_compatible", "ai_gateway"])
    .optional(),
  aiModel: z.string().trim().min(1).max(120).optional(),
  openaiBaseUrl: z.string().trim().url().optional(),
  temperature: z.number().min(0).max(1.5).optional(),
  features: z
    .object({
      voiceEnabled: z.boolean().optional(),
      cameraEnabled: z.boolean().optional(),
      motivationEnabled: z.boolean().optional(),
      memoryEnabled: z.boolean().optional(),
      signupEnabled: z.boolean().optional(),
    })
    .optional(),
  privacy: z
    .object({
      defaultRetentionDays: z.number().int().min(1).max(365).optional(),
      maxSavedCaptureSizeKb: z.number().int().min(100).max(4096).optional(),
      requireExplicitVisualConsent: z.boolean().optional(),
      adminCannotReadPrivateChats: z.literal(true).optional(),
    })
    .optional(),
});
