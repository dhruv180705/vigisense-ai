import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { serializeCase } from "@/lib/serializers";
import { safeJsonParse } from "@/lib/utils";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const statusFilter = searchParams.get("status");
    const where = statusFilter && statusFilter !== "ALL" ? { status: statusFilter } : {};

    const matches = await prisma.duplicateMatch.findMany({
      where,
      include: { caseA: true, caseB: true },
      orderBy: { score: "desc" },
    });

    return NextResponse.json({
      matches: matches.map((m) => ({
        id: m.id,
        score: m.score,
        status: m.status,
        reasons: safeJsonParse<string[]>(m.reasons, []),
        caseA: serializeCase(m.caseA),
        caseB: serializeCase(m.caseB),
        createdAt: m.createdAt.toISOString(),
        updatedAt: m.updatedAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error("GET /api/duplicates error:", error);
    return NextResponse.json({ error: "Failed to load duplicate matches" }, { status: 500 });
  }
}
