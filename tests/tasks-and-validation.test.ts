import { describe, it, expect } from "vitest";
import {
  taskCreateSchema,
  goalCreateSchema,
  memoryCreateSchema,
  privacyUpdateSchema,
} from "@/lib/validation/schemas";
import {
  TOOLS_REQUIRING_CONFIRMATION,
  executeValidatedToolCall,
} from "@/lib/ai/tools";

describe("Tasks, Goals & Smart Action Validation", () => {
  it("validates task creation payloads and applies defaults", () => {
    const parsed = taskCreateSchema.parse({
      title: "Finish sprint planning",
      priority: "high",
      category: "business",
    });

    expect(parsed.title).toBe("Finish sprint planning");
    expect(parsed.priority).toBe("high");
    expect(parsed.status).toBe("pending");
  });

  it("rejects empty task titles", () => {
    expect(() => taskCreateSchema.parse({ title: "   " })).toThrow();
  });

  it("validates goal creation with milestones", () => {
    const parsed = goalCreateSchema.parse({
      title: "Master TypeScript & Next.js",
      timeframe: "monthly",
      milestones: [{ id: "m1", title: "Build full-stack app", completed: false }],
    });

    expect(parsed.milestones).toHaveLength(1);
    expect(parsed.progress).toBe(0);
  });

  it("requires explicit user confirmation for consequential smart actions", async () => {
    expect(TOOLS_REQUIRING_CONFIRMATION.has("delete_task")).toBe(true);
    expect(TOOLS_REQUIRING_CONFIRMATION.has("propose_memory")).toBe(true);
    expect(TOOLS_REQUIRING_CONFIRMATION.has("draft_communication")).toBe(true);

    const res = await executeValidatedToolCall({
      userId: "user_1",
      name: "delete_task",
      args: { taskId: "task_123" },
      confirmedByUser: false,
    });

    expect(res.status).toBe("proposed");
    expect(res.summary).toContain("explicit confirmation");
  });

  it("executes document and motivational script smart actions cleanly", async () => {
    const docRes = await executeValidatedToolCall({
      userId: "user_1",
      name: "generate_document",
      args: {
        title: "Launch Checklist",
        docType: "checklist",
        contentMarkdown: "- Verify MongoDB\n- Verify AI keys",
      },
      confirmedByUser: false,
    });
    expect(docRes.status).toBe("executed");
    expect(docRes.summary).toContain("Launch Checklist");

    const motRes = await executeValidatedToolCall({
      userId: "user_1",
      name: "prepare_motivational_script",
      args: {
        topic: "discipline",
        script: "Aaj ka ek chhota kadam kal ki badi safalta banata hai.",
        practicalAction: "25 minute deep focus timer lagao.",
      },
      confirmedByUser: false,
    });
    expect(motRes.status).toBe("executed");
    expect(motRes.summary).toContain("discipline");
  });

  it("validates memory and privacy preference schemas", () => {
    const mem = memoryCreateSchema.parse({
      category: "language",
      key: "Preferred reply language",
      value: "Hinglish",
    });
    expect(mem.approvedByUser).toBe(true);

    const priv = privacyUpdateSchema.parse({
      cameraPermissionStatus: "revoked",
      allowPhotoSaving: false,
      retentionDays: 30,
    });
    expect(priv.cameraPermissionStatus).toBe("revoked");
  });
});
