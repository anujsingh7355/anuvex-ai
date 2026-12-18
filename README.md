# Anuvex AI — Personal AI Assistant

Developed by **Anuvex Technologies**.

Anuvex AI is a bilingual (Hindi, Hinglish, and English) personal productivity assistant and AI companion built with **Next.js (App Router + TypeScript)**, **Tailwind CSS**, **MongoDB Atlas (Mongoose)**, **Recharts**, and a **configurable server-side AI provider layer** supporting OpenAI, Google Gemini, Anthropic, Vercel AI Gateway, and OpenAI-compatible endpoints.

---

## Features & Pages

1. **Landing Page** (`/`) — Overview, dark/light mode, privacy commitments.
2. **Sign-Up & Login** (`/auth`, `/login`, `/signup`) — Session-based HTTP-only JWT authentication with bcrypt password hashing and rate limiting.
3. **AI Chat Dashboard** (`/dashboard`) — Streaming SSE AI responses, stop-generation control, animated AI orb, bilingual reply selector, conversation history, voice mic input, and Smart Action confirmation cards.
4. **Voice Assistant** (`/voice`) — Explicit Start/Stop Listening, Mute, Cancel TTS, Hindi (`hi-IN`) & English (`en-IN` / `en-US`) speech synthesis, spoken daily summary, and quick Hindi/Hinglish voice commands.
5. **Camera Assistant** (`/camera`) — Explicit camera permission request, live `CAMERA ACTIVE` indicator, Start/Stop Camera, frame capture, explicit visual AI upload consent, optional photo saving, and immediate deletion.
6. **Daily Motivation Engine** (`/motivation`) — Original Hindi motivational messages across 9 core topics with opening hook, message, practical action, affirmation, 30–60s voice script, and history.
7. **Personal Daily Planner** (`/planner`) — Setup wizard (goals, work/college hours, wake/sleep times, projects, priorities), AI schedule generation, time-block completion, custom blocks, and end-of-day review.
8. **Calendar** (`/calendar`) — 7-day schedule view combining daily plan blocks and task due dates.
9. **Tasks & Reminders** (`/tasks`) — Create, edit, prioritize, complete, postpone, and delete tasks with due dates and reminder timestamps.
10. **Goals & Progress Tracker** (`/goals`) — Daily/weekly/monthly/long-term goals, milestones, compassionate streaks, AI goal breakdown, and Recharts completion/progress charts.
11. **Personal Memory Settings** (`/memory`) — View, add, edit, delete, and categorize user-approved memories; master disable toggle; blocks passwords/OTPs/secrets.
12. **User Profile & Preferences** (`/settings`) — Language, timezone, routine, projects, and voice preferences.
13. **Privacy & Permissions** (`/privacy`) — Revocable camera/microphone permissions, retention window, reminder settings, and immediate capture purge.
14. **Admin Login** (`/admin/login`) — Separate rate-limited admin sign-in provisioned via environment variables.
15. **Admin Dashboard** (`/admin`) — Aggregate statistics, system health, AI provider configuration, feature flags, user management, error telemetry, and security audit logs (strictly excludes private user chats, memories, camera frames, and audio).
16. **Help & Documentation** (`/help`) — Quick reference and setup guide.

---

## Local Development Setup

### 1. Prerequisites
- Node.js **20.18+**
- A **MongoDB Atlas** cluster (or local MongoDB URI)
- An API key for at least one supported AI provider (`OPENAI_API_KEY`, `GEMINI_API_KEY`, `ANTHROPIC_API_KEY`, or `AI_GATEWAY_API_KEY`)

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env.local` and fill in your credentials:
```bash
cp .env.example .env.local
```

Required variables:
- `MONGODB_URI`: MongoDB Atlas connection string
- `AUTH_SECRET`: Strong random string (32+ characters)
- `AI_PROVIDER`: `openai` | `gemini` | `anthropic` | `ai_gateway` | `openai_compatible`
- `AI_MODEL`: Model ID (e.g. `gpt-4o-mini`, `gemini-2.5-flash`, `claude-3-5-sonnet-latest`)
- Provider key matching `AI_PROVIDER` (`OPENAI_API_KEY`, `GEMINI_API_KEY`, `ANTHROPIC_API_KEY`, or `AI_GATEWAY_API_KEY`)
- `ADMIN_EMAIL` & `ADMIN_PASSWORD`: Initial administrator credentials (never hardcoded in source)

### 4. Run Development Server
```bash
npm run dev
```
Open `http://localhost:3000`.

### 5. Run Typecheck, Tests & Production Build
```bash
npm run typecheck
npm test
npm run build
```

---

## Deployment Instructions (Vercel)

1. Push the repository to GitHub/GitLab/Bitbucket.
2. Import the project into **Vercel**.
3. Add all environment variables from `.env.example` into **Vercel Project Settings -> Environment Variables** (never prefix secrets with `NEXT_PUBLIC_`).
4. Ensure your MongoDB Atlas Network Access allows connections from Vercel (or configured VPC/allowlist).
5. Deploy. After deployment, visit `/api/health` to verify database and AI provider readiness, and sign in to `/admin/login` using your configured `ADMIN_EMAIL` and `ADMIN_PASSWORD`.

---

## API Documentation

### Health & Auth
- `GET /api/health` — Database, AI provider credential status, and feature flags.
- `POST /api/auth/signup` — Create user account and set HTTP-only session cookie.
- `POST /api/auth/login` — Authenticate user and set HTTP-only session cookie.
- `POST /api/auth/logout` — Clear session cookie.
- `GET /api/auth/me` — Return authenticated user profile.

### AI Chat, Voice, Camera & Smart Actions
- `GET /api/chat` — List authenticated user's conversations.
- `POST /api/chat` — Stream SSE AI response (`meta`, `delta`, `tool`, `done`, `error` events) with server-side Smart Action validation.
- `GET /api/chat/[id]` / `PATCH /api/chat/[id]` / `DELETE /api/chat/[id]` — Fetch, rename, or delete a conversation owned by the user.
- `POST /api/actions/execute` — Confirm or cancel proposed Smart Actions.
- `GET /api/voice/summary` / `POST /api/voice/summary` — Spoken daily task summary & voice command processor.
- `POST /api/camera/analyze` — Analyze a user-captured frame (requires `explicitVisualConsent: true`).
- `GET /api/camera/captures` / `DELETE /api/camera/captures` — List or delete optional saved captures.

### Productivity & Personalization
- `GET /api/motivation` / `POST /api/motivation` — Fetch history or generate Hindi daily motivation.
- `GET /api/planner` / `POST /api/planner` / `PATCH /api/planner` — Get, generate, or update daily time-blocked plans and end-of-day review.
- `GET /api/tasks` / `POST /api/tasks` / `PATCH /api/tasks/[id]` / `DELETE /api/tasks/[id]` — Full task & reminder CRUD.
- `GET /api/goals` / `POST /api/goals` / `PATCH /api/goals/[id]` / `DELETE /api/goals/[id]` — Goals, milestones, streaks, and weekly completion chart data.
- `POST /api/goals/[id]/breakdown` — AI breakdown of a goal into milestones and tasks.
- `GET /api/memory` / `POST /api/memory` / `PATCH /api/memory/[id]` / `DELETE /api/memory/[id]` — User-controlled personal memory.
- `GET /api/profile` / `PATCH /api/profile` — User profile, routine, and voice preferences.
- `GET /api/privacy` / `PATCH /api/privacy` / `DELETE /api/privacy` — Revocable camera/mic permissions, retention days, and media purge.
- `GET /api/privacy/export` — Export authenticated user data as downloadable JSON.

### Admin (RBAC Protected — `role === "admin"`)
- `POST /api/admin/auth/login` — Rate-limited admin login with env-based bootstrap.
- `GET /api/admin/overview` — Aggregate counts, AI latency/error metrics, system health.
- `GET /api/admin/users` / `PATCH /api/admin/users/[id]` — Manage user status/role (metadata only; excludes private chats/media).
- `GET /api/admin/config` / `PATCH /api/admin/config` — Configure AI provider, model, feature flags, and retention defaults.
- `GET /api/admin/audit-logs` — Security & administrative audit trail.
