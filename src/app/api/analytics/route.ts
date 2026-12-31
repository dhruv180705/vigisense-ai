import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const sourceFilter = searchParams.get("source");
    const where: Record<string, unknown> = {};
    if (sourceFilter && sourceFilter !== "ALL") where.source = sourceFilter;

    const cases = await prisma.safetyCase.findMany({ where });

    // Medication vs Reaction matrix (top 6 medications x top 6 reactions)
    const medCounts = new Map<string, number>();
    const rxCounts = new Map<string, number>();
    const formatTerm = (term: string) => {
      if (term.toLowerCase() === "gi bleeding") return "GI bleeding";
      return term.charAt(0).toUpperCase() + term.slice(1);
    };

    for (const c of cases) {
      const m = formatTerm(c.normalizedMedication);
      const r = formatTerm(c.normalizedReaction);
      medCounts.set(m, (medCounts.get(m) ?? 0) + 1);
      rxCounts.set(r, (rxCounts.get(r) ?? 0) + 1);
    }

    const topMeds = Array.from(medCounts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k]) => k);
    const topRxs = Array.from(rxCounts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k]) => k);

    const matrix = topMeds.map((med) => {
      const row: Record<string, string | number> = { medication: med };
      for (const rx of topRxs) row[rx] = 0;
      for (const c of cases) {
        const cm = formatTerm(c.normalizedMedication);
        const cr = formatTerm(c.normalizedReaction);
        if (cm === med && topRxs.includes(cr)) {
          row[cr] = (row[cr] as number) + 1;
        }
      }
      return row;
    });

    // Seriousness distribution
    const seriousnessDist = ["SERIOUS", "NON_SERIOUS", "UNKNOWN"].map((level) => ({
      level,
      count: cases.filter((c) => c.seriousness === level).length,
    }));

    // Source distribution
    const sourceMap = new Map<string, { source: string; total: number; serious: number }>();
    for (const c of cases) {
      const e = sourceMap.get(c.source) ?? { source: c.source, total: 0, serious: 0 };
      e.total += 1;
      if (c.seriousness === "SERIOUS") e.serious += 1;
      sourceMap.set(c.source, e);
    }

    // Monthly trend
    const trendMap = new Map<string, { month: string; total: number; serious: number; nonSerious: number }>();
    for (const c of cases) {
      const d = new Date(c.receivedDate);
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
      const label = d.toLocaleDateString("en-US", { month: "short", year: "2-digit", timeZone: "UTC" });
      const e = trendMap.get(key) ?? { month: label, total: 0, serious: 0, nonSerious: 0 };
      e.total += 1;
      if (c.seriousness === "SERIOUS") e.serious += 1;
      else e.nonSerious += 1;
      trendMap.set(key, e);
    }

    return NextResponse.json({
      totalCases: cases.length,
      topReactions: topRxs,
      matrix,
      seriousnessDistribution: seriousnessDist,
      sourcePatterns: Array.from(sourceMap.values()).sort((a, b) => b.total - a.total),
      monthlyTrend: Array.from(trendMap.entries()).sort((a, b) => a[0].localeCompare(b[0])).map(([, v]) => v),
    });
  } catch (error) {
    console.error("GET /api/analytics error:", error);
    return NextResponse.json({ error: "Failed to load analytics" }, { status: 500 });
  }
}
