# NexusAI CRM — Intelligent CRM Platform

An AI-powered CRM (Customer Relationship Management) platform built with Vite + React + Tailwind CSS (Frontend) and Node.js + Express + Prisma (Backend) with local machine learning lead scoring, sentiment analysis, AI email auto-generation, support tickets auto-categorization, and a RAG document search knowledge assistant.

---

## Technical Stack & Architecture

- **Frontend**: React, React Router v6, Tailwind CSS, Recharts (analytics graphs), Zustand (persistent auth & states), Framer Motion (visual micro-animations), Lucide icons.
- **Backend**: Express.js, Prisma ORM, WebSockets (for live AI chat), JWT double-token auth pattern (Access + Refresh tokens).
- **Databases**: PostgreSQL (with `pgvector` for embedding matching), Redis (for queues/cache).
- **AI/ML**: Local Ollama (`llama3.2` + `nomic-embed-text` for RAG), OpenAI, Groq, or Gemini via unified OpenAI-compatible client. Includes a complete `MOCK_AI=true` fallback system so that the entire app works flawlessly without any API keys.

---

## Quick Start Guide

Follow these simple steps to spin up the CRM platform on your local machine:

### 1. Database & Cache Services (Docker)
Ensure Docker is installed and running, then start the containers:
```bash
docker compose up -d
```
*This will spin up Postgres (configured with the `pgvector` extension) and Redis on their default ports.*

---

### 2. Backend Setup
1. Navigate into the backend folder:
   ```bash
   cd backend
   ```
2. Copy the sample environment file and configure variables (default works out-of-the-box in mock mode):
   ```bash
   copy .env.example .env
   ```
3. Install dependencies:
   ```bash
   npm install
   ```
4. Run migrations to initialize schema and tables:
   ```bash
   npx prisma migrate dev --name init
   ```
5. Seed the database with 5 roles, 20 customers, 50 leads, 30 tickets, and meetings:
   ```bash
   npm run db:seed
   ```
6. Start the API server:
   ```bash
   npm run dev
   ```
   *The backend will boot up at:* **`http://localhost:4000`**

---

### 2b. Running with Local AI (Ollama)
1. Install [Ollama](https://ollama.com) locally (or start the optional Docker service with `docker compose --profile ollama up -d`).
2. Pull the chat and embedding models:
   ```bash
   ollama pull llama3.2
   ollama pull nomic-embed-text
   ```
3. In `backend/.env`, set:
   ```env
   AI_PROVIDER=ollama
   OLLAMA_BASE_URL=http://localhost:11434
   OLLAMA_MODEL=llama3.2
   OLLAMA_EMBED_MODEL=nomic-embed-text
   MOCK_AI=false
   ```
4. Apply the Prisma schema update (`npx prisma db push` in `backend/`) so `document_chunks.embedding` supports variable vector dimensions (e.g., 768 for `nomic-embed-text`).

---

### 3. Frontend Setup
1. Open a new terminal and navigate to the frontend folder:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```
   *The application will boot up at:* **`http://localhost:5173`**

---

## Demo Accounts

Login using one of the pre-seeded users (all passwords are `password123`):

- **Admin Account**: `admin@aicrm.com`
- **Sales Manager**: `manager@aicrm.com`
- **Sales Employee**: `john@aicrm.com`
- **Support Agent**: `support@aicrm.com`
