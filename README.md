<div align="center">

# Ragora AI

**Turn your documents into an AI chat assistant you can embed on any website.**

Upload your content, customize a widget, and let visitors get accurate, source-grounded answers 24/7, with analytics on what they ask.

[**Try the live product →**](https://ragora-ai.vercel.app)

![License](https://img.shields.io/badge/license-MIT-7F5AF0?style=flat-square)
![Next.js](https://img.shields.io/badge/Next.js-15-black?style=flat-square&logo=nextdotjs)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white)
![Python](https://img.shields.io/badge/Python-3776AB?style=flat-square&logo=python&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)

</div>

---

## What is Ragora AI?

Ragora AI is a SaaS platform for building **document-grounded chat widgets**. Instead of a generic chatbot that guesses, your widget answers only from the knowledge you upload: help docs, policies, product guides, FAQs.

**Built for:** startups, support teams, agencies, and course creators who want a trustworthy AI assistant on their site without building a RAG stack themselves.

## How it works

1. **Upload** your documents (PDF, TXT, Markdown, DOCX). Processing runs in the background and each file shows `processing`, `ready`, or `failed`.
2. **Build** a widget: pick a chat model, set allowed domains, and customize it in the builder.
3. **Embed** the widget on your website.
4. **Learn** from visitor conversations, feedback, and analytics, then improve your knowledge base.

## Features

### For your visitors
- **Grounded answers** retrieved from your own documents
- **Conversation memory**: follow-up questions work (last 6 messages are used as context)
- **Helpful / Not helpful** feedback on every answer
- **Regenerate** a response with one click

### For you (the owner)
- **Widget builder** with per-widget chat model selection
- **Multi-format uploads**: PDF, TXT, Markdown, DOCX
- **Analytics dashboard**: usage over time (30 days by default, up to 90) and helpful / not-helpful counts
- **Conversation history**: search by text or visitor, paginate, export to CSV or JSON
- **Enable / disable** a widget at any time
- **Automatic model fallback**: if the primary model fails, a fallback model is tried once so visitors still get an answer

### Security and control
- **Domain allow-listing**: restrict where your widget can run
- **Rate limiting** per IP, per widget, and per visitor
- **Email verification** before an account gets a session
- **Signed, expiring password-reset tokens** that stop working once the password changes
- **JWT authentication** and OAuth sign-in (Google, GitHub)
- **Upload limits**: PDFs capped at 20 MB and 200 pages by default
- **Privacy-minded logging**: only method, path, status, and duration are logged, never request bodies or tokens

## Architecture

```text
 Visitor's website                Ragora AI Dashboard
 ┌──────────────┐                ┌────────────────────┐
 │ Embedded     │                │ Next.js frontend   │
 │ chat widget  │                │ (builder, analytics)│
 └──────┬───────┘                └─────────┬──────────┘
        │                                  │
        └──────────────┬───────────────────┘
                       ▼
            ┌─────────────────────┐
            │  FastAPI backend    │
            │  auth • rate limits │
            │  origin checks      │
            └───┬─────────┬───────┘
                ▼         ▼
      ┌────────────┐  ┌──────────────────┐
      │ Supabase   │  │ Retrieval + LLM  │
      │ data/store │  │ (Groq models)    │
      └────────────┘  └──────────────────┘
```

**Document pipeline:** upload → parse → clean → chunk → embed → store → retrieve at question time → generate a grounded answer.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 15, React, TypeScript, Tailwind CSS, Framer Motion, shadcn/ui |
| Backend | FastAPI, Python, Pydantic, AsyncIO |
| Data | Supabase (PostgreSQL) |
| AI | Groq-hosted chat models with fallback, embeddings, retrieval pipeline |
| Infra | Docker, GitHub Actions CI, Vercel (frontend), Railway / Render (backend) |

## Getting started

### Prerequisites
- Python 3.10+
- Node.js 18+
- A Supabase project
- A Groq API key

### 1. Clone

```bash
git clone https://github.com/Henilll/ragora-ai.git
cd ragora-ai
```

### 2. Database

Run the SQL files in your Supabase SQL editor:

- `supabase/widget_feedback.sql` (required for feedback)
- `supabase/widget_analytics.sql` (optional, faster analytics; a Python fallback is used if not installed)

For existing projects, also run `supabase/chat_incomplete_answers.sql` so interrupted chat answers can be marked incomplete in history.

### 3. Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

### 4. Frontend

```bash
cd frontend
npm install
npm run dev
```

### Or run the backend with Docker

```bash
docker-compose up --build
```

## Configuration

### Backend

```env
# Required
JWT_SECRET=                  # long random value; must be identical across instances
DATABASE_URL=
GROQ_API_KEY=

# Models
GROQ_FALLBACK_MODEL=         # used once if the primary model returns 400/404

# OAuth
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=

# Optional: bootstrap an admin (both must be set; rotate the password after first use)
BOOTSTRAP_ADMIN_EMAIL=
BOOTSTRAP_ADMIN_PASSWORD=

# Optional: upload limits
MAX_PDF_BYTES=
MAX_PDF_PAGES=
```

> The backend will not start without `JWT_SECRET`.

### Frontend

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
```

In production (Vercel), set this to your real backend URL, for example `https://your-backend.onrender.com`. Use `https` if the frontend is `https`, and never point it at `localhost` or the frontend's own domain. `NEXT_PUBLIC_` values are baked in at build time, so **redeploy after changing it**.

## API overview

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Sign in |
| POST | `/api/upload` | Upload a knowledge document |
| GET | `/api/documents` | List your documents |
| DELETE | `/api/document/:id` | Delete a document |
| POST | `/widgets/{id}/feedback` | Submit helpful / not-helpful feedback |
| POST | `/widgets/{id}/regenerate` | Regenerate the last answer |

## Roadmap

- [ ] Multi-tenant workspaces and team roles
- [ ] Billing and usage-based plans
- [ ] More data sources (website crawl, Notion, Google Drive)
- [ ] Source citations shown in widget answers
- [ ] Vector store scaling and sharding

**Intentionally not included yet:** multi-agent workflows, MCP, and default web search. They add latency, cost, and hallucination risk that do not fit a document-grounded widget today.

## Contributing

Contributions are welcome.

```bash
git checkout -b feature/your-feature
git commit -m "Add your feature"
git push origin feature/your-feature
```

Then open a pull request. CI runs backend tests and a frontend build on every PR.

## License

MIT © 2026 Ragora AI

## Author

**Henil Bhavsar** · AI/ML Engineer
[GitHub](https://github.com/Henilll) · [LinkedIn](https://www.linkedin.com/in/henil-bhavsar-18b45b311/) · henilbhavsar164@gmail.com

---

<div align="center">

**[Try Ragora AI → ragora-ai.vercel.app](https://ragora-ai.vercel.app)**

</div>
