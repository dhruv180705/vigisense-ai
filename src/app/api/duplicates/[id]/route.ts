import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const patchSchema = z.object({
  disposition: z.enum(["CONFIRMED_NEW", "SUSPECTED_DUPLICATE", "FOLLOW_UP"]),
  note: z.string().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid disposition payload" }, { status: 400 });
    }

    const match = await prisma.duplicateMatch.findUnique({
      where: { id },
      include: { caseA: true, caseB: true },
    });
    if (!match) {
      return NextResponse.json({ error: "Duplicate match not found" }, { status: 404 });
    }

    const { disposition, note } = parsed.data;
    const updated = await prisma.duplicateMatch.update({
      where: { id },
      data: { status: disposition },
    });

    await prisma.safetyCase.update({
      where: { id: match.caseBId },
      data: {
        duplicateDisposition: disposition,
        linkedCaseId: disposition === "CONFIRMED_NEW" ? null : match.caseAId,
        status: disposition === "FOLLOW_UP" ? "FOLLOW_UP_REQUIRED" : match.caseB.status,
      },
    });

    const details = `Duplicate comparison (${match.caseA.caseNumber} ↔ ${match.caseB.caseNumber}) resolved as ${disposition}${note ? `: ${note}` : "."}`;
    await prisma.auditEvent.createMany({
      data: [
        { caseId: match.caseAId, action: "DUPLICATE_REVIEWED", actor: "Safety Analyst", details },
        { caseId: match.caseBId, action: "DUPLICATE_REVIEWED", actor: "Safety Analyst", details },
      ],
    });

    return NextResponse.json({ match: updated });
  } catch (error) {
    console.error("PATCH /api/duplicates/[id] error:", error);
    return NextResponse.json({ error: "Failed to update duplicate disposition" }, { status: 500 });
  }
}
