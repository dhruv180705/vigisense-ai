import { prisma } from "./prisma";
import { safeJsonParse } from "./utils";

export interface CopilotResponse {
  answer: string;
  mode: "DATABASE_GROUNDED_DETERMINISTIC";
  highlights: Array<{ label: string; value: string }>;
  caseRefs: Array<{ id: string; caseNumber: string; medication: string; reaction: string; status: string }>;
  suggestedQueries: string[];
}

const DEFAULT_SUGGESTIONS = [
  "Which medications have the highest number of reports?",
  "Summarize this month's incoming safety cases.",
  "Show cases requiring further review.",
  "Identify frequently reported reactions.",
  "Explain why two cases were flagged as potential duplicates.",
];

export async function runCopilotQuery(rawQuery: string): Promise<CopilotResponse> {
  const q = rawQuery.toLowerCase().trim();

  // 1. Medications with highest reports
  if (q.includes("medication") || q.includes("drug") || q.includes("highest") || q.includes("top")) {
    const cases = await prisma.safetyCase.findMany({
      select: { id: true, caseNumber: true, normalizedMedication: true, suspectedMedication: true, reportedReaction: true, status: true },
    });
    const counts = new Map<string, number>();
    for (const c of cases) {
      counts.set(c.normalizedMedication, (counts.get(c.normalizedMedication) ?? 0) + 1);
    }
    const sorted = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    const topMed = sorted[0]?.[0] ?? "none";
    const refs = cases
      .filter((c) => c.normalizedMedication === topMed)
      .slice(0, 4)
      .map((c) => ({
        id: c.id,
        caseNumber: c.caseNumber,
        medication: c.suspectedMedication,
        reaction: c.reportedReaction,
        status: c.status,
      }));

    return {
      answer: `Based on ${cases.length} stored safety reports, the most frequently reported suspected medication is **${topMed}** (${sorted[0]?.[1] ?? 0} reports). Note: report frequency reflects spontaneous reporting volume, not established medical causation.`,
      mode: "DATABASE_GROUNDED_DETERMINISTIC",
      highlights: sorted.map(([med, count]) => ({
        label: med.charAt(0).toUpperCase() + med.slice(1),
        value: `${count} reports`,
      })),
      caseRefs: refs,
      suggestedQueries: DEFAULT_SUGGESTIONS,
    };
  }

  // 2. Duplicate explanation
  if (q.includes("duplicate") || q.includes("match") || q.includes("similar")) {
    const matches = await prisma.duplicateMatch.findMany({
      where: { status: "OPEN" },
      include: { caseA: true, caseB: true },
      orderBy: { score: "desc" },
      take: 3,
    });

    if (matches.length === 0) {
      return {
        answer: "There are currently no open suspected duplicate matches in the database.",
        mode: "DATABASE_GROUNDED_DETERMINISTIC",
        highlights: [{ label: "Open Matches", value: "0" }],
        caseRefs: [],
        suggestedQueries: DEFAULT_SUGGESTIONS,
      };
    }

    const top = matches[0];
    const reasons = safeJsonParse<string[]>(top.reasons, []);
    return {
      answer: `The highest-scoring open duplicate candidate is **${top.caseA.caseNumber}** vs **${top.caseB.caseNumber}** with a similarity score of **${top.score.toFixed(1)}%**. Flagged reasons: ${reasons.join("; ")}. Human analyst review is required before classifying as a duplicate or follow-up.`,
      mode: "DATABASE_GROUNDED_DETERMINISTIC",
      highlights: matches.map((m) => ({
        label: `${m.caseA.caseNumber} ↔ ${m.caseB.caseNumber}`,
        value: `${m.score.toFixed(1)}%`,
      })),
      caseRefs: [
        {
          id: top.caseA.id,
          caseNumber: top.caseA.caseNumber,
          medication: top.caseA.suspectedMedication,
          reaction: top.caseA.reportedReaction,
          status: top.caseA.status,
        },
        {
          id: top.caseB.id,
          caseNumber: top.caseB.caseNumber,
          medication: top.caseB.suspectedMedication,
          reaction: top.caseB.reportedReaction,
          status: top.caseB.status,
        },
      ],
      suggestedQueries: DEFAULT_SUGGESTIONS,
    };
  }

  // 3. Cases requiring review / follow-up
  if (q.includes("review") || q.includes("pending") || q.includes("follow-up") || q.includes("follow up") || q.includes("attention")) {
    const pending = await prisma.safetyCase.findMany({
      where: { status: { in: ["UNDER_REVIEW", "FOLLOW_UP_REQUIRED", "EXTRACTED"] } },
      orderBy: [{ seriousness: "asc" }, { receivedDate: "desc" }],
      take: 8,
    });
    const totalPending = await prisma.safetyCase.count({
      where: { status: { in: ["UNDER_REVIEW", "FOLLOW_UP_REQUIRED", "EXTRACTED"] } },
    });
    const seriousPending = await prisma.safetyCase.count({
      where: {
        status: { in: ["UNDER_REVIEW", "FOLLOW_UP_REQUIRED", "EXTRACTED"] },
        seriousness: "SERIOUS",
      },
    });

    return {
      answer: `There are currently **${totalPending}** cases pending human action (Extracted, Under Review, or Follow-up Required), including **${seriousPending}** marked as potentially serious.`,
      mode: "DATABASE_GROUNDED_DETERMINISTIC",
      highlights: [
        { label: "Total Pending", value: String(totalPending) },
        { label: "Potentially Serious", value: String(seriousPending) },
        { label: "Follow-up Required", value: String(pending.filter((p) => p.status === "FOLLOW_UP_REQUIRED").length) },
      ],
      caseRefs: pending.slice(0, 5).map((c) => ({
        id: c.id,
        caseNumber: c.caseNumber,
        medication: c.suspectedMedication,
        reaction: c.reportedReaction,
        status: c.status,
      })),
      suggestedQueries: DEFAULT_SUGGESTIONS,
    };
  }

  // 4. Frequently reported reactions
  if (q.includes("reaction") || q.includes("adverse") || q.includes("event") || q.includes("symptom")) {
    const cases = await prisma.safetyCase.findMany({
      select: { id: true, caseNumber: true, suspectedMedication: true, reportedReaction: true, normalizedReaction: true, status: true },
    });
    const counts = new Map<string, number>();
    for (const c of cases) {
      counts.set(c.normalizedReaction, (counts.get(c.normalizedReaction) ?? 0) + 1);
    }
    const sorted = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    const topRx = sorted[0]?.[0] ?? "";
    return {
      answer: `Across **${cases.length}** stored reports, the most frequently reported normalized reaction is **${topRx}** (${sorted[0]?.[1] ?? 0} cases). Reported associations require clinical assessment and do not imply proven causation.`,
      mode: "DATABASE_GROUNDED_DETERMINISTIC",
      highlights: sorted.map(([rx, count]) => ({
        label: rx.charAt(0).toUpperCase() + rx.slice(1),
        value: `${count} cases`,
      })),
      caseRefs: cases
        .filter((c) => c.normalizedReaction === topRx)
        .slice(0, 4)
        .map((c) => ({
          id: c.id,
          caseNumber: c.caseNumber,
          medication: c.suspectedMedication,
          reaction: c.reportedReaction,
          status: c.status,
        })),
      suggestedQueries: DEFAULT_SUGGESTIONS,
    };
  }

  // 5. Default: Monthly / overall summary
  const [total, serious, pending, approved, openDups, recent] = await Promise.all([
    prisma.safetyCase.count(),
    prisma.safetyCase.count({ where: { seriousness: "SERIOUS" } }),
    prisma.safetyCase.count({ where: { status: { in: ["UNDER_REVIEW", "EXTRACTED", "FOLLOW_UP_REQUIRED"] } } }),
    prisma.safetyCase.count({ where: { status: "APPROVED" } }),
    prisma.duplicateMatch.count({ where: { status: "OPEN" } }),
    prisma.safetyCase.findMany({ orderBy: { receivedDate: "desc" }, take: 4 }),
  ]);

  return {
    answer: `VigiSense currently tracks **${total}** safety cases in the local database: **${serious}** potentially serious, **${pending}** awaiting human review or follow-up, **${approved}** approved, and **${openDups}** open suspected duplicate pairs.`,
    mode: "DATABASE_GROUNDED_DETERMINISTIC",
    highlights: [
      { label: "Total Cases", value: String(total) },
      { label: "Potentially Serious", value: String(serious) },
      { label: "Pending Review", value: String(pending) },
      { label: "Open Duplicates", value: String(openDups) },
    ],
    caseRefs: recent.map((c) => ({
      id: c.id,
      caseNumber: c.caseNumber,
      medication: c.suspectedMedication,
      reaction: c.reportedReaction,
      status: c.status,
    })),
    suggestedQueries: DEFAULT_SUGGESTIONS,
  };
}
