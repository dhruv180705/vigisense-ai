import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { serializeCase } from "@/lib/serializers";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const sourceFilter = searchParams.get("source");
    const seriousnessFilter = searchParams.get("seriousness");
    const statusFilter = searchParams.get("status");

    const where: Record<string, unknown> = {};
    if (sourceFilter && sourceFilter !== "ALL") where.source = sourceFilter;
    if (seriousnessFilter && seriousnessFilter !== "ALL") where.seriousness = seriousnessFilter;
    if (statusFilter && statusFilter !== "ALL") where.status = statusFilter;

    const [cases, openDuplicates, recentAudit] = await Promise.all([
      prisma.safetyCase.findMany({ where, orderBy: { receivedDate: "desc" } }),
      prisma.duplicateMatch.count({ where: { status: "OPEN" } }),
      prisma.auditEvent.findMany({
        orderBy: { createdAt: "desc" },
        take: 10,
        include: { case: { select: { caseNumber: true, suspectedMedication: true } } },
      }),
    ]);

    const total = cases.length;
    const pendingReview = cases.filter((c) =>
      ["RECEIVED", "EXTRACTED", "UNDER_REVIEW", "FOLLOW_UP_REQUIRED"].includes(c.status)
    ).length;
    const seriousCount = cases.filter((c) => c.seriousness === "SERIOUS").length;
    const approvedCount = cases.filter((c) => c.status === "APPROVED").length;

    // Status breakdown
    const statusMap = new Map<string, number>();
    for (const s of ["RECEIVED", "EXTRACTED", "UNDER_REVIEW", "APPROVED", "FOLLOW_UP_REQUIRED"]) {
      statusMap.set(s, 0);
    }
    for (const c of cases) {
      statusMap.set(c.status, (statusMap.get(c.status) ?? 0) + 1);
    }
    const statusDistribution = Array.from(statusMap.entries()).map(([status, count]) => ({
      status,
      count,
    }));

    // Monthly adverse reaction trend
    const trendMap = new Map<string, { month: string; total: number; serious: number }>();
    for (const c of cases) {
      const d = new Date(c.receivedDate);
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
      const label = d.toLocaleDateString("en-US", { month: "short", year: "2-digit", timeZone: "UTC" });
      const entry = trendMap.get(key) ?? { month: label, total: 0, serious: 0 };
      entry.total += 1;
      if (c.seriousness === "SERIOUS") entry.serious += 1;
      trendMap.set(key, entry);
    }
    const trends = Array.from(trendMap.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([, v]) => v);

    // Medication-wise frequency
    const medMap = new Map<string, number>();
    for (const c of cases) {
      const label = c.normalizedMedication.charAt(0).toUpperCase() + c.normalizedMedication.slice(1);
      medMap.set(label, (medMap.get(label) ?? 0) + 1);
    }
    const medicationFrequency = Array.from(medMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([medication, count]) => ({ medication, count }));

    // Source-wise distribution
    const sourceMap = new Map<string, number>();
    for (const c of cases) {
      sourceMap.set(c.source, (sourceMap.get(c.source) ?? 0) + 1);
    }
    const sourceDistribution = Array.from(sourceMap.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([source, count]) => ({ source, count }));

    // Immediate attention queue (serious + not approved, or follow-up required)
    const attentionQueue = cases
      .filter((c) => c.status !== "APPROVED" && (c.seriousness === "SERIOUS" || c.status === "FOLLOW_UP_REQUIRED"))
      .slice(0, 8)
      .map(serializeCase);

    return NextResponse.json({
      metrics: {
        total,
        pendingReview,
        seriousCount,
        suspectedDuplicates: openDuplicates,
        approvedCount,
      },
      trends,
      statusDistribution,
      medicationFrequency,
      sourceDistribution,
      attentionQueue,
      recentActivity: recentAudit.map((a) => ({
        id: a.id,
        caseId: a.caseId,
        caseNumber: a.case.caseNumber,
        medication: a.case.suspectedMedication,
        action: a.action,
        actor: a.actor,
        details: a.details,
        createdAt: a.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error("Dashboard API error:", error);
    return NextResponse.json({ error: "Failed to load dashboard metrics" }, { status: 500 });
  }
}
