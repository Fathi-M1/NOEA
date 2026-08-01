# NOEA

> **NOEA** is an AI creative partner that transforms ideas into refined visual
> concepts through an iterative five-stage creative process — and, unlike most
> AI creative tools, remembers what makes each creator's work theirs.

Built for the **IBM AI Builders Challenge — July: Creative Industries**.

[![Watch the Demo Video](https://youtube.com)](https://www.youtube.com/watch?v=8Fcpz26etSQ)

---

# The Problem

Two people. Same AI tool. Same prompt. Same result. Every session starts
from zero — whatever a creator discovered last time is gone the moment
they close the tab. The tool has no eye of its own, and it never
remembers whose eye it borrowed.

# The Solution

NOEA runs every project through five phases. Four of them exist, in some
form, in most creative tools. The fifth doesn't:

- 🧠 **Sense** — understands intent, builds a structured Creative Brief
- 🎨 **Sample** — four genuinely distinct visual directions, not four variations of one
- ✨ **Shape** — targeted, iterative refinement via steering controls and a single-instruction Direction field
- 🖼️ **Stage** — the finished artwork
- 🧬 **Signature** — learns a creator's style over time from a weighted evidence model, feeding every future brief

# Selected Challenge Theme

**Creative Industries** — AI as a creative partner, not a one-shot content generator.

---

# Tech Stack

## Frontend
- Next.js 16
- React
- TypeScript
- Tailwind CSS
- shadcn/ui
- Framer Motion

## Backend
- Next.js Route Handlers
- Supabase / PostgreSQL
- Row Level Security (RLS)

## AI
- IBM watsonx Granite 4-H-Small
- FLUX.1 Kontext Pro (fal.ai)

---

# Architecture
Sense/Shape → IBM Granite (watsonx.ai)
interprets intent, refines Direction edits
falls back to a rule-based enhancer if unavailable —
Direction text is never silently dropped

Sample → FLUX.1 Kontext Pro (text-to-image)
Shape → FLUX.1 Kontext Pro (image-to-image, requires source image_url)

All state → Supabase Postgres, RLS-scoped per user

---

# Project Structure

app/
components/
features/
hooks/
services/
lib/
types/
utils/
supabase/
public/


---

# Environment Variables

Create a `.env.local` file:

NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

WATSONX_API_KEY=
WATSONX_PROJECT_ID=
WATSONX_URL=https://us-south.ml.cloud.ibm.com

FAL_API_KEY=

USE_MOCK_AI=true


`USE_MOCK_AI=false` enables live Granite + fal.ai generation.
`true` runs entirely on a local mock generator — no API cost, safe for
review.

---

# Getting Started

```bash
npm install
npm run dev
```

Open `http://localhost:3000`

> **Note on deployment:** this repo isn't deployed to a public URL. The
> demo video shows it running live against real Granite and FLUX.1
> Kontext Pro calls — public deployment was skipped deliberately to
> avoid unauthenticated visitors consuming the project's limited API
> credits during judging. It deploys cleanly to Vercel with the env vars
> above.

---

# Status

Complete — all five phases (Sense, Sample, Shape, Stage, Signature) are
functional end-to-end, including live IBM Granite and FLUX.1 Kontext Pro
integration.

# Roadmap (post-submission)

- User-editable Signature
- Expanded automated testing

---

# Built With IBM Bob

Architecture and implementation planning, all five workflow phases and
their API routes, the Supabase schema and RLS policies, and the full
UI — design tokens, landing page, authenticated shell, and every core
screen — built end-to-end in IBM Bob.

---

# License

MIT License
