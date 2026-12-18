# அறம் AI CRM — Intelligent CRM Platform

An AI-assisted Customer Relationship Management workspace built with **Vite + React + Tailwind CSS** (frontend) and **Node.js + Express + Prisma** (backend), backed by **Supabase (PostgreSQL + pgvector)** and local **Ollama** models for chat, embeddings, lead scoring, sentiment, ticket triage, email drafting, and RAG knowledge search.

---

## Architecture

| Layer | Technology |
| --- | --- |
| **Frontend** | React 18, React Router v6, Tailwind CSS, Recharts, Zustand, Framer Motion, Lucide icons — *Warm Editorial* design |
| **Backend** | Express.js, Prisma ORM, WebSockets (`/ws` for live AI chat), JWT access + refresh tokens |
| **Database** | **Supabase Postgres** with the `pgvector` extension for RAG document embeddings |
| **AI (local)** | **Ollama** — `llama3.2` for chat/completions, `nomic-embed-text` (768-dim) for RAG embeddings |
| **Cache/Queues** | Redis (optional — disabled by default, not required to run the CRM) |
| **Email** | Nodemailer when SMTP credentials are set; simulated delivery otherwise |

---

## Prerequisites

- **Node.js 18+** and npm
- **Ollama** installed and running locally ([ollama.com](https://ollama.com))
- A **Supabase** project ([supabase.com](https://supabase.com) — free tier works)

---

## 1. Supabase Setup (one-time)

1. Create a project in the Supabase dashboard.
2. Go to **Project Settings → Database → Connection string** and copy two URLs:
   - **Transaction pooler** (port `6543`) → used for `DATABASE_URL`
   - **Session pooler / Direct** (port `5432`) → used for `DIRECT_URL` (Prisma CLI migrations/push)
3. Open `backend/.env` and paste them (replace the placeholders):

   ```env
   DATABASE_URL="postgresql://postgres.<project-ref>:<db-password>@aws-0-<region>.pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1"
   DIRECT_URL="postgresql://postgres.<project-ref>:<db-password>@aws-0-<region>.pooler.supabase.com:5432/postgres"
   ```

   > Prisma CLI (`db push`, `db seed`, `studio`) uses `DIRECT_URL`; the running API server uses the pooled `DATABASE_URL`.

4. Create the database tables — choose **one**:
   - **Option A (recommended):** open **SQL Editor → New query** in Supabase, paste the contents of [`supabase/schema.sql`](supabase/schema.sql), and click **Run**. This creates the `vector` extension, enums, tables, and indexes.
   - **Option B:** from the project root run `npm run db:push` (Prisma creates the tables and enables `pgvector`).

5. Seed demo data (users, customers, leads, tickets, meetings) from the project root:

   ```bash
   npm run db:seed
   ```

---

## 2. Ollama Setup

```bash
ollama pull llama3.2
ollama pull nomic-embed-text
```

Make sure Ollama is running (`ollama serve` if it is not already running in the background). The defaults in `backend/.env` already point to it:

```env
AI_PROVIDER=ollama
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama3.2
OLLAMA_EMBED_MODEL=nomic-embed-text
MOCK_AI=false
```

---

## 3. Install Dependencies

From the project root (`C:\Users\venka\Downloads\RAG CRM`):

```bash
npm run install:all
```

Or install each part separately: `npm install` (root), `cd frontend && npm install`, `cd backend && npm install`.

---

## 4. Run the App

Open **Command Prompt** in the project root and run:

```bash
npm start
```

This starts **both** servers with one command:

- **Backend API:** http://localhost:4000
- **Frontend app:** http://localhost:5173

Press `Ctrl+C` to stop both. Use `npm run dev` instead if you want nodemon auto-reload on backend changes. The launcher script (`scripts/start.js`) spawns Node directly, so it works reliably from Windows Command Prompt, PowerShell, and Git Bash.

> If the backend logs *"Database connection failed"* at startup, the API still starts and `/health` responds, but login and data routes return `503 Database is unreachable` until the Supabase URLs in `backend/.env` are filled in. Restart after editing `.env`.

---

## Demo Accounts

All seeded users use the password **`password123`**:

| Role | Email |
| --- | --- |
| Admin | `admin@aicrm.com` |
| Sales Manager | `manager@aicrm.com` |
| Sales Employee | `john@aicrm.com` |
| Sales Employee | `emma@aicrm.com` |
| Support Agent | `support@aicrm.com` |

---

## Verification & Testing

Run these checks after starting the servers (Command Prompt / PowerShell):

```bash
curl http://localhost:4000/health
```
Expected: `{"status":"ok","service":"அறம் AI backend","aiMode":"live","aiProvider":"ollama",...}`

```bash
curl http://localhost:4000/api/ai/mode
```
Expected: `{"mode":"live","provider":"ollama","model":"llama3.2","embeddingModel":"nomic-embed-text","baseUrl":"http://localhost:11434"}`

```bash
curl http://localhost:4000/api/ai/ollama/status
```
Expected: `{"reachable":true,...,"models":["nomic-embed-text:latest","llama3.2:latest"]}`

```bash
curl -X POST http://localhost:4000/api/auth/login -H "Content-Type: application/json" -d "{\"email\":\"admin@aicrm.com\",\"password\":\"password123\"}"
```
Expected: JSON with `user`, `accessToken`, `refreshToken` (once Supabase is configured and seeded).

Then verify in the browser at **http://localhost:5173**:

1. **Login page** shows the **அறம் AI** wordmark and "Revenue Workspace" branding.
2. **Login** with `admin@aicrm.com` / `password123` → Dashboard loads pipeline, ticket, and activity metrics from Supabase.
3. **Sidebar / header** displays **அறம் AI**; navigate through Leads, Customers, Tickets, Meetings, Email, Analytics, and RAG Knowledge Base without console errors.
4. **AI Assistant widget** (bottom-right) answers via Ollama (`llama3.2`).
5. **Email page → AI generate** returns a drafted subject/body.
6. **RAG page**: upload a `.txt` or `.pdf` document, wait for status *ready*, then ask a question — answer cites the uploaded file (uses `nomic-embed-text` + pgvector similarity).
7. **Frontend production build:** `npm run build` from the root completes with no errors.

---

## Project Structure

```
├── backend/
│   ├── .env.example          # Environment template (Supabase + Ollama)
│   ├── prisma/
│   │   ├── schema.prisma     # Prisma models (Postgres + pgvector)
│   │   └── seed.js           # Demo data seeder
│   └── src/
│       ├── server.js         # Bootstraps Express + WebSocket (port 4000)
│       ├── app.js            # Routes, CORS, security middleware
│       ├── lib/openai.js     # Unified AI client (Ollama default, OpenAI-compatible)
│       ├── modules/          # auth, leads, customers, tickets, meetings, emails, analytics, ai, rag
│       └── middleware/       # JWT auth, error handling
├── frontend/
│   ├── index.html            # அறம் AI title + fonts (Fraunces / Inter / Noto Tamil)
│   ├── vite.config.js        # Dev proxy → backend :4000
│   └── src/                  # React pages, components, store
├── supabase/schema.sql       # SQL to initialize Supabase database
├── scripts/start.js          # One-command launcher for `npm start`
└── package.json              # Root scripts: start, dev, db:push, db:seed, build
```

---

## Troubleshooting

- **`Database is unreachable` / Prisma `P1001`** — confirm `DATABASE_URL` and `DIRECT_URL` in `backend/.env` are your real Supabase URLs (the placeholders won't connect), and that the database schema exists (`supabase/schema.sql` or `npm run db:push`).
- **`prepared statement already exists`** — make sure `DATABASE_URL` uses the pooler on port `6543` **with** `?pgbouncer=true&connection_limit=1`.
- **Ollama unreachable** — run `ollama serve` (or open the Ollama app) and confirm `ollama list` shows `llama3.2` and `nomic-embed-text`. Check `http://localhost:4000/api/ai/ollama/status`.
- **RAG answers say no documents found** — ensure the document status is *ready* in the RAG page; embeddings require Ollama's `nomic-embed-text` model.
- **Want mock AI without Ollama?** Set `MOCK_AI=true` in `backend/.env` (canned responses, no real embeddings stored).
- **Port already in use** — stop the previous run (`Ctrl+C`) or change `PORT` in `backend/.env` and update the proxy targets in `frontend/vite.config.js`.
- **Redis** — optional and disabled by default (`ENABLE_REDIS=false`). The CRM runs fully on Supabase without Redis.

> **Production note:** change `JWT_SECRET` / `JWT_REFRESH_SECRET` in `backend/.env`, never commit `.env`, and restrict `FRONTEND_URL` to your deployed frontend origin.
