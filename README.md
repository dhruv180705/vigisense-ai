# VigiSense AI — Intelligent Drug Safety Operations Platform

> **Live Demo:** **[https://vigisense-ai.vercel.app](https://vigisense-ai.vercel.app)**  
> **GitHub Repository:** [https://github.com/dhruv180705/vigisense-ai](https://github.com/dhruv180705/vigisense-ai)  
> **Educational Prototype Notice:** VigiSense AI is an independent portfolio project built with **synthetic patient data only**. It is **not** clinically validated, GxP-qualified, or regulatory-compliant (FDA/EMA/ICH E2B).

---

## 1. Business Problem

Pharmacovigilance (drug safety) teams process high volumes of unstructured adverse event reports from physicians, patients, pharmacists, literature, and regulatory feeds. Manual triage faces three major bottlenecks:

1. **Slow, error-prone intake** of free-text narratives with inconsistent completeness.
2. **Duplicate reporting** caused by brand/generic synonyms (e.g., *Lipitor* vs *Atorvastatin*), paraphrased reactions (*elevated liver enzymes* vs *hepatotoxicity*), and follow-up submissions.
3. **Fragmented operational visibility** across case lifecycle states, seriousness criteria, and audit trails.

## 2. Proposed Solution

VigiSense AI pairs a cinematic Three.js & GSAP product introduction with an obsidian, dark-first pharmacovigilance command centre — delivering human-in-the-loop AI intake, explainable duplicate detection, auditable case management, safety intelligence analytics, and a database-grounded Safety Copilot.

## 3. Architecture

- **Frontend:** Next.js App Router, TypeScript, Tailwind CSS, Three.js, GSAP ScrollTrigger, Framer Motion, Recharts, Lucide React
- **Backend:** Next.js Server-side API Routes with Zod validation
- **Database:** Prisma ORM with **Neon PostgreSQL** in production (108 synthetic safety cases and 18 duplicate match pairs persisted; idempotent seeding on deploy)
- **AI Layer:** Google Gemini (`gemini-2.5-flash`) with structured JSON output via `@google/genai`, plus a clearly labeled **Deterministic Demo Mode** when `GEMINI_API_KEY` is not set
- **Testing:** Automated unit evaluation suite (`tests/core.test.ts`)

```text
src/
├── app/
│   ├── page.tsx                  # Cinematic Three.js & GSAP Product Landing ("Intelligence for Safer Medicines.")
│   ├── dashboard/page.tsx        # Safety Operations Command Centre (asymmetric 7/5 layout)
│   ├── intake/page.tsx           # Split-screen AI Case Intake & Review
│   ├── duplicates/page.tsx       # Side-by-side Duplicate Detection Arena
│   ├── cases/page.tsx            # Searchable/Sortable Case Repository
│   ├── cases/[id]/page.tsx       # Case Dossier, Lifecycle Stepper & Audit Trail
│   ├── analytics/page.tsx        # Medication × Reaction Intelligence Heatmap & Velocity Charts
│   ├── showcase/page.tsx         # Redirects cleanly to /
│   └── api/                      # REST API routes (dashboard, cases, intake, duplicates, analytics, copilot)
├── components/                   # AppShell, HeroScene3D, MotionPrimitives, Logo, CopilotDrawer, StatusBadge, Toast
└── lib/                          # prisma, duplicate-detection, extraction, copilot, sample-reports, types
```

## 4. Duplicate Detection Methodology

Each incoming or edited case is normalized and scored (0–100) against existing cases sharing the same normalized medication:

| Factor | Weight | Method |
| :--- | :---: | :--- |
| Medication Name | 35% | INN/brand synonym map + Dice/Jaccard similarity |
| Reported Reaction | 30% | Canonical reaction map + Dice/Jaccard similarity |
| Event Date Proximity | 15% | Decay window (0 days = 100%, ≤30 days scaled) |
| Patient Demographics | 12% | Exact/close age match (7%) + gender match (5%) |
| Narrative Overlap | 8% | Token-level Jaccard similarity (stopwords removed) |

Cases scoring ≥ `62%` are flagged for **human analyst review** with explainable reasons. **Safety reports are never automatically deleted or merged.**

## 5. Production Deployment

- **Hosting:** Vercel (`iad1`, public access enabled — no mandatory login)
- **Database:** Separate Neon PostgreSQL instance (`vigisense-ai-db`), provisioned via Vercel Marketplace
- **Build Command:** `prisma generate && prisma db push && tsx prisma/seed.ts && next build` (seeding is idempotent and skips when records already exist)
- **AI Mode:** Runs out of the box in **Deterministic Demo Mode** with no API key required. Set `GEMINI_API_KEY` in Vercel environment variables to enable live Gemini AI extraction.

## 6. Local Development Setup

```bash
git clone https://github.com/dhruv180705/vigisense-ai.git
cd vigisense-ai
npm install
cp .env.example .env
# Set VIGISENSE_AI_DB_DATABASE_URL and VIGISENSE_AI_DB_DATABASE_URL_UNPOOLED in .env
# (Or switch provider in prisma/schema.prisma to "sqlite" for zero-config local SQLite)
npx prisma db push
npx tsx prisma/seed.ts
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## 7. Two-Minute Recruiter Demo Walkthrough

1. Open **[https://vigisense-ai.vercel.app](https://vigisense-ai.vercel.app)** to experience the interactive Three.js hero with live database counters.
2. Click **Launch Command Centre** (`/dashboard`) to review KPIs computed from 108 seeded synthetic cases, the triage queue, and live charts.
3. Open **AI Intake (`/intake`)** and select the first preloaded sample (*Atorvastatin — Muscle Pain & Elevated Liver Enzymes*).
4. Click **Extract Structured Case & Check Duplicates** to see structured fields, verbatim evidence quotes, and the duplicate alert against `VS-2026-0001`.
5. Explore **Duplicate Detection (`/duplicates`)** to compare candidate pairs side by side with the animated similarity arc gauge.
6. Inspect **Case Management (`/cases`)** to search, sort, export CSV, or advance lifecycle status (`Received → Extracted → Under Review → Approved / Follow-up Required`).
7. Review **Safety Analytics (`/analytics`)** and query **AI Copilot** from the header for database-grounded insights.

## 8. Automated Evaluation Tests

```bash
npx tsx tests/core.test.ts
```

Latest verified result: **6/6 passed** (medication normalization, reaction normalization, duplicate scoring above/below threshold, complete extraction with quotes, and zero-hallucination missing-field handling including negation detection).

## 9. Known Limitations

- Single-tenant educational prototype without authentication/RBAC.
- PDF upload uses lightweight text extraction for text-based PDFs (no OCR for scanned images).
- Copilot uses controlled deterministic database queries rather than unrestricted SQL generation.
- Data is 100% synthetic and not suitable for real patient safety reporting.
