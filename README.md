# VigiSense AI — Intelligent Drug Safety Operations Platform

> **Educational Prototype Notice:** VigiSense AI is an independent portfolio project built with **synthetic patient data only**. It is **not** clinically validated, GxP-qualified, or regulatory-compliant (FDA/EMA/ICH E2B).

---

## 1. Business Problem

Pharmacovigilance (drug safety) teams process high volumes of unstructured adverse event reports from physicians, patients, pharmacists, literature, and regulatory feeds. Manual triage faces three major bottlenecks:

1. **Slow, error-prone intake** of free-text narratives with inconsistent completeness.
2. **Duplicate reporting** caused by brand/generic synonyms (e.g., *Lipitor* vs *Atorvastatin*), paraphrased reactions (*elevated liver enzymes* vs *hepatotoxicity*), and follow-up submissions.
3. **Fragmented operational visibility** across case lifecycle states, seriousness criteria, and audit trails.

## 2. Proposed Solution

VigiSense AI combines human-in-the-loop AI intake, explainable duplicate detection, auditable case management, safety intelligence analytics, and a database-grounded Safety Copilot into a single full-stack platform.

## 3. Architecture

- **Frontend:** Next.js App Router, TypeScript, Tailwind CSS, Recharts, Lucide React
- **Backend:** Next.js Server-side API Routes with Zod validation
- **Database:** Prisma ORM with SQLite (`dev.db`) for zero-config local persistence (schema ready for PostgreSQL)
- **AI Layer:** Google Gemini (`gemini-2.5-flash`) with structured JSON output via `@google/genai`, plus a clearly labeled **Deterministic Demo Mode** when `GEMINI_API_KEY` is not set
- **Testing:** Automated unit evaluation suite (`tests/core.test.ts`)

```text
src/
├── app/
│   ├── page.tsx                  # Safety Operations Command Centre
│   ├── intake/page.tsx           # Split-screen AI Case Intake & Review
│   ├── duplicates/page.tsx       # Side-by-side Duplicate Comparison
│   ├── cases/page.tsx            # Searchable/Sortable Case Table
│   ├── cases/[id]/page.tsx       # Case Detail, Lifecycle & Audit Trail
│   ├── analytics/page.tsx        # Medication vs Reaction Intelligence
│   └── api/                      # REST API routes (dashboard, cases, intake, duplicates, analytics, copilot)
├── components/                   # AppShell, Logo, CopilotDrawer, StatusBadge, Toast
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

## 5. Setup Instructions

```bash
npm install
cp .env.example .env
npx prisma db push
npx prisma generate
npx tsx prisma/seed.ts
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Optional Gemini AI Mode

Add your API key to `.env`:

```env
GEMINI_API_KEY="your-gemini-api-key"
```

When omitted, extraction runs in clearly labeled **Demo Mode (Deterministic)** so the entire recruiter workflow works locally without paid API access.

## 6. Two-Minute Recruiter Demo Walkthrough

1. Open **Command Centre (`/`)** to review live KPIs computed from 108 seeded synthetic cases.
2. Go to **AI Case Intake (`/intake`)** and click the first preloaded sample (*Atorvastatin — Muscle Pain & Elevated Liver Enzymes*).
3. Click **Extract Structured Case & Check Duplicates**.
4. Inspect the extracted fields, verbatim supporting evidence quotes, and the **Duplicate Match alert** against `VS-2026-0001`.
5. Click **Save Case & Screen Duplicates** to persist the case and jump to **Duplicate Detection (`/duplicates`)**.
6. Compare both cases side by side and classify as **Confirm Duplicate**, **Mark as Follow-up**, or **Distinct / New Report**.
7. Open any case in **Case Management (`/cases`)** to transition its lifecycle (`Received → Extracted → Under Review → Approved / Follow-up Required`) and inspect the timestamped audit trail.
8. Click **AI Copilot** in the top bar and ask *"Which medications have the highest number of reports?"* or *"Explain why two cases were flagged as potential duplicates."*

## 7. Automated Evaluation Tests

Run the core business logic tests with:

```bash
npx tsx tests/core.test.ts
```

## 8. Deployment Notes

For cloud deployment (e.g., Vercel + Neon/Supabase PostgreSQL):
1. Update `provider = "postgresql"` in `prisma/schema.prisma`.
2. Set `DATABASE_URL` to your PostgreSQL connection string.
3. Optionally set `GEMINI_API_KEY` as a server-side environment variable.
4. Run `npx prisma db push && npx tsx prisma/seed.ts` against the target database.

## 9. Known Limitations

- Single-tenant educational prototype without authentication/RBAC.
- PDF upload uses lightweight text extraction for text-based PDFs (no OCR for scanned images).
- Copilot uses controlled deterministic database queries rather than unrestricted SQL generation.
- Data is 100% synthetic and not suitable for real patient safety reporting.
