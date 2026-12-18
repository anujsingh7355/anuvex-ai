import { z } from "zod";
import type { AIToolSpec } from "./provider";
import { Task } from "@/lib/db/models/Task";
import { Goal } from "@/lib/db/models/Goal";
import { DailyPlan } from "@/lib/db/models/DailyPlan";
import { Memory, MEMORY_CATEGORIES } from "@/lib/db/models/Memory";
import { PrivacyPreference } from "@/lib/db/models/PrivacyPreference";

export const SMART_ACTION_TOOLS: AIToolSpec[] = [
  {
    name: "create_task",
    description:
      "Create a new productivity task for the user. Only call when the user asks to add a task or agrees to add one.",
    parameters: {
      type: "object",
      properties: {
        title: { type: "string", description: "Clear task title" },
        description: { type: "string", description: "Optional task details" },
        category: {
          type: "string",
          enum: ["work", "study", "business", "health", "personal", "skill"],
        },
        priority: { type: "string", enum: ["high", "medium", "low"] },
        dueDate: { type: "string", description: "Optional ISO-8601 due date" },
        reminderAt: {
          type: "string",
          description: "Optional ISO-8601 reminder timestamp",
        },
      },
      required: ["title"],
    },
  },
  {
    name: "create_reminder",
    description:
      "Schedule a specific reminder with a timestamp for the user.",
    parameters: {
      type: "object",
      properties: {
        title: { type: "string", description: "What to remind the user about" },
        reminderAt: {
          type: "string",
          description: "ISO-8601 date-time string for the reminder",
        },
        priority: { type: "string", enum: ["high", "medium", "low"] },
      },
      required: ["title", "reminderAt"],
    },
  },
  {
    name: "add_schedule_block",
    description:
      "Add or update a time block in the user's daily plan for a given YYYY-MM-DD date.",
    parameters: {
      type: "object",
      properties: {
        date: { type: "string", description: "Date in YYYY-MM-DD format" },
        startTime: { type: "string", description: "HH:MM 24h start time" },
        endTime: { type: "string", description: "HH:MM 24h end time" },
        title: { type: "string", description: "Activity title" },
        category: {
          type: "string",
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
        },
      },
      required: ["date", "startTime", "endTime", "title"],
    },
  },
  {
    name: "generate_document",
    description:
      "Generate a structured Markdown document, checklist, SOP, or plan outline for the user.",
    parameters: {
      type: "object",
      properties: {
        title: { type: "string" },
        docType: {
          type: "string",
          enum: ["checklist", "plan", "notes", "proposal", "study_guide"],
        },
        contentMarkdown: { type: "string" },
      },
      required: ["title", "contentMarkdown"],
    },
  },
  {
    name: "prepare_motivational_script",
    description:
      "Prepare an original Hindi or Hinglish motivational script with an actionable step.",
    parameters: {
      type: "object",
      properties: {
        topic: { type: "string" },
        script: { type: "string" },
        practicalAction: { type: "string" },
      },
      required: ["topic", "script"],
    },
  },
  {
    name: "summarize_project",
    description:
      "Summarize matching tasks and goals from the user's workspace for a project or topic keyword.",
    parameters: {
      type: "object",
      properties: {
        projectQuery: { type: "string", description: "Project keyword to match" },
      },
      required: ["projectQuery"],
    },
  },
  {
    name: "propose_memory",
    description:
      "Propose saving a user preference, goal, or ongoing project to personal memory. Requires user confirmation before storing.",
    parameters: {
      type: "object",
      properties: {
        category: {
          type: "string",
          enum: [...MEMORY_CATEGORIES],
        },
        key: { type: "string", description: "Short label for the memory" },
        value: { type: "string", description: "Non-sensitive detail to remember" },
      },
      required: ["category", "key", "value"],
    },
  },
  {
    name: "draft_communication",
    description:
      "Prepare an email or social media post draft for the user to review. Does NOT send or publish automatically.",
    parameters: {
      type: "object",
      properties: {
        channel: { type: "string", enum: ["email", "linkedin", "x", "whatsapp"] },
        recipientOrAudience: { type: "string" },
        subject: { type: "string" },
        body: { type: "string" },
      },
      required: ["channel", "body"],
    },
  },
  {
    name: "delete_task",
    description:
      "Request deletion of a specific task by ID. Always requires user confirmation.",
    parameters: {
      type: "object",
      properties: {
        taskId: { type: "string" },
        reason: { type: "string" },
      },
      required: ["taskId"],
    },
  },
];

// Consequential or persistent memory actions require explicit user confirmation
export const TOOLS_REQUIRING_CONFIRMATION = new Set<string>([
  "propose_memory",
  "draft_communication",
  "delete_task",
]);

const createTaskArgsSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(1500).optional().default(""),
  category: z
    .enum(["work", "study", "business", "health", "personal", "skill"])
    .optional()
    .default("work"),
  priority: z.enum(["high", "medium", "low"]).optional().default("medium"),
  dueDate: z.string().optional(),
  reminderAt: z.string().optional(),
});

const createReminderArgsSchema = z.object({
  title: z.string().trim().min(1).max(200),
  reminderAt: z.string().min(1),
  priority: z.enum(["high", "medium", "low"]).optional().default("medium"),
});

const scheduleBlockArgsSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  title: z.string().trim().min(1).max(200),
  category: z
    .enum(["priority", "work", "study", "break", "meal", "business", "skill", "review"])
    .optional()
    .default("work"),
});

const generateDocArgsSchema = z.object({
  title: z.string().trim().min(1).max(200),
  docType: z
    .enum(["checklist", "plan", "notes", "proposal", "study_guide"])
    .optional()
    .default("notes"),
  contentMarkdown: z.string().trim().min(1).max(8000),
});

const motivationalScriptArgsSchema = z.object({
  topic: z.string().trim().min(1).max(120),
  script: z.string().trim().min(1).max(3000),
  practicalAction: z.string().trim().max(400).optional().default(""),
});

const summarizeProjectArgsSchema = z.object({
  projectQuery: z.string().trim().min(1).max(120),
});

const proposeMemoryArgsSchema = z.object({
  category: z.enum(MEMORY_CATEGORIES),
  key: z.string().trim().min(1).max(120),
  value: z.string().trim().min(1).max(1000),
});

const draftCommArgsSchema = z.object({
  channel: z.enum(["email", "linkedin", "x", "whatsapp"]),
  recipientOrAudience: z.string().optional().default(""),
  subject: z.string().optional().default(""),
  body: z.string().trim().min(1).max(4000),
});

const deleteTaskArgsSchema = z.object({
  taskId: z.string().min(1),
  reason: z.string().optional(),
});

export async function executeValidatedToolCall(params: {
  userId: string;
  name: string;
  args: Record<string, unknown>;
  confirmedByUser: boolean;
}): Promise<{ status: "executed" | "proposed" | "failed"; summary: string }> {
  const { userId, name, args, confirmedByUser } = params;

  if (TOOLS_REQUIRING_CONFIRMATION.has(name) && !confirmedByUser) {
    return {
      status: "proposed",
      summary: `Action "${name}" requires your explicit confirmation before execution.`,
    };
  }

  try {
    if (name === "create_task") {
      const parsed = createTaskArgsSchema.parse(args);
      const task = await Task.create({
        userId,
        title: parsed.title,
        description: parsed.description,
        category: parsed.category,
        priority: parsed.priority,
        dueDate: parsed.dueDate ? new Date(parsed.dueDate) : null,
        reminderAt: parsed.reminderAt ? new Date(parsed.reminderAt) : null,
      });
      return {
        status: "executed",
        summary: `Created task "${task.title}" (${task.priority} priority).`,
      };
    }

    if (name === "create_reminder") {
      const parsed = createReminderArgsSchema.parse(args);
      const reminderDate = new Date(parsed.reminderAt);
      if (Number.isNaN(reminderDate.getTime())) {
        return { status: "failed", summary: "Invalid reminder date/time." };
      }
      const task = await Task.create({
        userId,
        title: parsed.title,
        category: "personal",
        priority: parsed.priority,
        reminderAt: reminderDate,
        dueDate: reminderDate,
      });
      return {
        status: "executed",
        summary: `Scheduled reminder "${task.title}" for ${reminderDate.toLocaleString()}.`,
      };
    }

    if (name === "add_schedule_block") {
      const parsed = scheduleBlockArgsSchema.parse(args);
      const block = {
        id: `blk_${Date.now()}`,
        startTime: parsed.startTime,
        endTime: parsed.endTime,
        title: parsed.title,
        category: parsed.category,
        completed: false,
      };
      await DailyPlan.findOneAndUpdate(
        { userId, date: parsed.date },
        {
          $setOnInsert: { userId, date: parsed.date, generatedBy: "ai" },
          $push: { blocks: block },
        },
        { upsert: true, new: true }
      );
      return {
        status: "executed",
        summary: `Added schedule block "${parsed.title}" (${parsed.startTime}–${parsed.endTime}) on ${parsed.date}.`,
      };
    }

    if (name === "generate_document") {
      const parsed = generateDocArgsSchema.parse(args);
      return {
        status: "executed",
        summary: `Document (${parsed.docType}): ${parsed.title}\n\n${parsed.contentMarkdown}`,
      };
    }

    if (name === "prepare_motivational_script") {
      const parsed = motivationalScriptArgsSchema.parse(args);
      return {
        status: "executed",
        summary: `Motivational Script (${parsed.topic}): ${parsed.script}${
          parsed.practicalAction ? `\nAction: ${parsed.practicalAction}` : ""
        }`,
      };
    }

    if (name === "summarize_project") {
      const parsed = summarizeProjectArgsSchema.parse(args);
      const regex = new RegExp(
        parsed.projectQuery.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i"
      );
      const [tasks, goals] = await Promise.all([
        Task.find({
          userId,
          $or: [{ title: regex }, { description: regex }],
        })
          .limit(10)
          .lean(),
        Goal.find({
          userId,
          $or: [{ title: regex }, { description: regex }],
        })
          .limit(5)
          .lean(),
      ]);
      const completed = tasks.filter((t) => t.status === "completed").length;
      return {
        status: "executed",
        summary: `Project summary for "${parsed.projectQuery}": ${tasks.length} matching tasks (${completed} completed), ${goals.length} matching goals.`,
      };
    }

    if (name === "propose_memory") {
      const parsed = proposeMemoryArgsSchema.parse(args);
      const privacy = await PrivacyPreference.findOne({ userId }).lean();
      if (privacy && !privacy.memoryEnabled) {
        return {
          status: "failed",
          summary: "Personal memory is currently disabled in your Privacy Settings.",
        };
      }
      if (
        privacy &&
        !privacy.allowedMemoryCategories.includes(parsed.category)
      ) {
        return {
          status: "failed",
          summary: `Memory category "${parsed.category}" is disabled in your Memory Settings.`,
        };
      }
      await Memory.create({
        userId,
        category: parsed.category,
        key: parsed.key,
        value: parsed.value,
        approvedByUser: true,
        source: "assistant_approved",
      });
      return {
        status: "executed",
        summary: `Saved approved memory "${parsed.key}" under ${parsed.category}.`,
      };
    }

    if (name === "draft_communication") {
      const parsed = draftCommArgsSchema.parse(args);
      return {
        status: "executed",
        summary: `Prepared ${parsed.channel} draft${
          parsed.subject ? ` ("${parsed.subject}")` : ""
        }. No external message was sent — review and send manually.\n\n${parsed.body}`,
      };
    }

    if (name === "delete_task") {
      const parsed = deleteTaskArgsSchema.parse(args);
      const deleted = await Task.findOneAndDelete({
        _id: parsed.taskId,
        userId,
      });
      if (!deleted) {
        return {
          status: "failed",
          summary: "Task not found or you do not have permission to delete it.",
        };
      }
      return {
        status: "executed",
        summary: `Deleted task "${deleted.title}".`,
      };
    }

    return { status: "failed", summary: `Unsupported tool "${name}".` };
  } catch (err) {
    return {
      status: "failed",
      summary:
        err instanceof Error ? err.message : "Failed to validate or execute action.",
    };
  }
}
