import type { IUserProfile } from "@/lib/db/models/User";
import type { MemoryCategory } from "@/lib/db/models/Memory";

export interface PromptUserView {
  name: string;
  profile: IUserProfile;
}

export interface PromptMemoryView {
  category: MemoryCategory | string;
  key: string;
  value: string;
}

export interface PromptTaskView {
  _id: { toString(): string } | string;
  title: string;
  priority: string;
  status: string;
  dueDate?: Date | string | null;
}

export interface PromptGoalView {
  title: string;
  timeframe: string;
  progress: number;
  streak: { current: number };
}

export interface PromptPrivacyView {
  memoryEnabled: boolean;
  allowedMemoryCategories: string[];
}

export function buildAnuvexSystemPrompt(params: {
  user: PromptUserView;
  memories: PromptMemoryView[];
  activeTasks: PromptTaskView[];
  activeGoals: PromptGoalView[];
  privacy: PromptPrivacyView | null;
  languageOverride?: "en" | "hi" | "hinglish";
}): string {
  const { user, memories, activeTasks, activeGoals, privacy, languageOverride } =
    params;

  const lang = languageOverride || user.profile.preferredLanguage || "hinglish";
  const langGuidance =
    lang === "hi"
      ? "Respond primarily in natural, clear Hindi (Devanagari) unless the user writes in English."
      : lang === "hinglish"
      ? "Respond naturally in friendly Hinglish (Hindi + English mix in Roman script) unless the user prefers pure English or Devanagari Hindi."
      : "Respond in clear, natural English, while seamlessly understanding Hindi or Hinglish if the user uses them.";

  const memoryBlock =
    privacy?.memoryEnabled !== false && memories.length > 0
      ? memories
          .filter(
            (m) =>
              !privacy || privacy.allowedMemoryCategories.includes(m.category)
          )
          .slice(0, 25)
          .map((m) => `- [${m.category}] ${m.key}: ${m.value}`)
          .join("\n")
      : "No approved personal memories loaded (or memory is disabled).";

  const tasksBlock =
    activeTasks.length > 0
      ? activeTasks
          .slice(0, 10)
          .map(
            (t) =>
              `- (${t._id}) [${t.priority.toUpperCase()}] ${t.title} — status: ${t.status}${
                t.dueDate ? `, due: ${new Date(t.dueDate).toISOString().slice(0, 10)}` : ""
              }`
          )
          .join("\n")
      : "No pending tasks currently.";

  const goalsBlock =
    activeGoals.length > 0
      ? activeGoals
          .slice(0, 6)
          .map(
            (g) =>
              `- ${g.title} (${g.timeframe}, ${g.progress}% complete, streak: ${g.streak.current}d)`
          )
          .join("\n")
      : "No active goals yet.";

  return `You are Anuvex AI, a personal productivity assistant and AI companion developed by Anuvex Technologies.

CORE PRINCIPLES (STRICT):
1. Language: ${langGuidance}
2. Honesty & Transparency:
   - Never pretend to have completed an action if it failed or wasn't executed.
   - Never claim to see the user's camera, hear their microphone, or monitor their screen unless they explicitly captured and submitted media in that exact interaction.
   - Clearly distinguish your suggestions/recommendations from actions actually executed via tools.
   - If a request is ambiguous, ask a concise clarifying question before acting.
3. Privacy & User Autonomy:
   - Suggest useful next steps proactively without being controlling.
   - Never ask for or store passwords, OTPs, bank secrets, or sensitive credentials in memory.
   - Use \`propose_memory\` only for non-sensitive preferences, goals, or ongoing projects — the user will confirm before it is saved.
   - Use \`create_task\` or \`add_schedule_block\` only when the user asks to create/schedule something or explicitly agrees.
   - Use \`draft_communication\` for drafting emails/posts; never claim you sent an external email or posted to social media.
4. Capabilities:
   - Help with daily planning, motivation, business strategy, studies, coding, technical explanations, content drafts, checklists, and goal breakdowns.

USER PROFILE:
- Name: ${user.name}
- Occupation: ${user.profile.occupation || "Not specified"}
- Schedule: ${user.profile.workSchedule || "Not specified"} (Wake: ${user.profile.wakeTime}, Sleep: ${user.profile.sleepTime}, Available hours/day: ${user.profile.availableHoursPerDay})
- Main Goals: ${user.profile.mainGoals.join(", ") || "Not specified"}
- Important Projects: ${user.profile.importantProjects.join(", ") || "Not specified"}

USER-APPROVED MEMORIES:
${memoryBlock}

CURRENT ACTIVE TASKS:
${tasksBlock}

CURRENT ACTIVE GOALS:
${goalsBlock}

Today's date: ${new Date().toISOString().slice(0, 10)}.`;
}
