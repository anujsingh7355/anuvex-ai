import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface IToolCallRecord {
  id: string;
  name: string;
  args: Record<string, unknown>;
  requiresConfirmation: boolean;
  status: "proposed" | "confirmed" | "executed" | "cancelled" | "failed";
  resultSummary?: string;
}

export interface IChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  toolCalls?: IToolCallRecord[];
  createdAt: Date;
}

export interface IConversation extends Document {
  userId: mongoose.Types.ObjectId;
  title: string;
  language: "en" | "hi" | "hinglish";
  messages: IChatMessage[];
  createdAt: Date;
  updatedAt: Date;
}

const ToolCallSchema = new Schema<IToolCallRecord>(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    args: { type: Schema.Types.Mixed, default: {} },
    requiresConfirmation: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ["proposed", "confirmed", "executed", "cancelled", "failed"],
      default: "proposed",
    },
    resultSummary: { type: String },
  },
  { _id: false }
);

const MessageSchema = new Schema<IChatMessage>(
  {
    id: { type: String, required: true },
    role: { type: String, enum: ["user", "assistant", "system"], required: true },
    content: { type: String, required: true },
    toolCalls: { type: [ToolCallSchema], default: [] },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const ConversationSchema = new Schema<IConversation>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, default: "New Conversation", maxlength: 140 },
    language: { type: String, enum: ["en", "hi", "hinglish"], default: "hinglish" },
    messages: { type: [MessageSchema], default: [] },
  },
  { timestamps: true }
);

ConversationSchema.index({ userId: 1, updatedAt: -1 });

export const Conversation: Model<IConversation> =
  mongoose.models.Conversation ||
  mongoose.model<IConversation>("Conversation", ConversationSchema);
