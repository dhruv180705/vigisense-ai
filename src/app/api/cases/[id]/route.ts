import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { serializeCase } from "@/lib/serializers";
import { normalizeMedication, normalizeReaction } from "@/lib/duplicate-detection";
import { safeJsonParse } from "@/lib/utils";

const patchCaseSchema = z.object({
  status: z.enum(["RECEIVED", "EXTRACTED", "UNDER_REVIEW", "APPROVED", "FOLLOW_UP_REQUIRED"]).optional(),
  patientAge: z.number().int().min(0).max(120).nullable().optional(),
  patientGender: z.string().nullable().optional(),
  suspectedMedication: z.string().min(1).optional(),
  reportedReaction: z.string().min(1).optional(),
  eventDate: z.string().nullable().optional(),
  reporterName: z.string().nullable().optional(),
  country: z.string().nullable().optional(),
  seriousness: z.enum(["SERIOUS", "NON_SERIOUS", "UNKNOWN"]).optional(),
  reviewerNotes: z.string().nullable().optional(),
  duplicateDisposition: z.enum(["NONE", "PENDING_REVIEW", "CONFIRMED_NEW", "SUSPECTED_DUPLICATE", "FOLLOW_UP"]).optional(),
  actor: z.string().optional(),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const found = await prisma.safetyCase.findUnique({
      where: { id },
      include: {
        auditEvents: { orderBy: { createdAt: "desc" } },
        matchesAsA: { include: { caseB: true } },
        matchesAsB: { include: { caseA: true } },
      },
    });

    if (!found) {
      return NextResponse.json({ error: "Case not found" }, { status: 404 });
    }

    const duplicates = [
      ...found.matchesAsA.map((m) => ({
        id: m.id,
        score: m.score,
        status: m.status,
        reasons: safeJsonParse<string[]>(m.reasons, []),
        otherCase: serializeCase(m.caseB),
      })),
      ...found.matchesAsB.map((m) => ({
        id: m.id,
        score: m.score,
        status: m.status,
        reasons: safeJsonParse<string[]>(m.reasons, []),
        otherCase: serializeCase(m.caseA),
      })),
    ].sort((a, b) => b.score - a.score);

    return NextResponse.json({
      case: serializeCase(found),
      auditEvents: found.auditEvents.map((e) => ({
        id: e.id,
        action: e.action,
        actor: e.actor,
        details: e.details,
        createdAt: e.createdAt.toISOString(),
      })),
      duplicates,
    });
  } catch (error) {
    console.error("GET /api/cases/[id] error:", error);
    return NextResponse.json({ error: "Failed to load case" }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = patchCaseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid update payload", details: parsed.error.flatten() }, { status: 400 });
    }

    const existing = await prisma.safetyCase.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Case not found" }, { status: 404 });
    }

    const data = parsed.data;
    const updateData: Record<string, unknown> = {};
    const changes: string[] = [];

    if (data.status && data.status !== existing.status) {
      updateData.status = data.status;
      changes.push(`Status: ${existing.status} → ${data.status}`);
    }
    if (data.suspectedMedication && data.suspectedMedication !== existing.suspectedMedication) {
      updateData.suspectedMedication = data.suspectedMedication;
      updateData.normalizedMedication = normalizeMedication(data.suspectedMedication);
      changes.push(`Medication updated to ${data.suspectedMedication}`);
    }
    if (data.reportedReaction && data.reportedReaction !== existing.reportedReaction) {
      updateData.reportedReaction = data.reportedReaction;
      updateData.normalizedReaction = normalizeReaction(data.reportedReaction);
      changes.push(`Reaction updated to ${data.reportedReaction}`);
    }
    if (data.patientAge !== undefined && data.patientAge !== existing.patientAge) {
      updateData.patientAge = data.patientAge;
      changes.push(`Patient age updated to ${data.patientAge ?? "Not reported"}`);
    }
    if (data.patientGender !== undefined && data.patientGender !== existing.patientGender) {
      updateData.patientGender = data.patientGender;
      changes.push(`Patient gender updated to ${data.patientGender ?? "Not reported"}`);
    }
    if (data.eventDate !== undefined && data.eventDate !== existing.eventDate) {
      updateData.eventDate = data.eventDate;
      changes.push(`Event date updated to ${data.eventDate ?? "Not reported"}`);
    }
    if (data.reporterName !== undefined && data.reporterName !== existing.reporterName) {
      updateData.reporterName = data.reporterName;
      changes.push(`Reporter updated`);
    }
    if (data.country !== undefined && data.country !== existing.country) {
      updateData.country = data.country;
      changes.push(`Country updated to ${data.country ?? "Not reported"}`);
    }
    if (data.seriousness && data.seriousness !== existing.seriousness) {
      updateData.seriousness = data.seriousness;
      changes.push(`Seriousness: ${existing.seriousness} → ${data.seriousness}`);
    }
    if (data.reviewerNotes !== undefined) {
      updateData.reviewerNotes = data.reviewerNotes;
      changes.push("Reviewer notes updated");
    }
    if (data.duplicateDisposition && data.duplicateDisposition !== existing.duplicateDisposition) {
      updateData.duplicateDisposition = data.duplicateDisposition;
      changes.push(`Duplicate disposition: ${data.duplicateDisposition}`);
    }

    const updated = await prisma.safetyCase.update({
      where: { id },
      data: updateData,
    });

    if (changes.length > 0) {
      await prisma.auditEvent.create({
        data: {
          caseId: id,
          action: data.status ? `STATUS_${data.status}` : "CASE_UPDATED",
          actor: data.actor ?? "Safety Analyst",
          details: changes.join("; "),
        },
      });
    }

    return NextResponse.json({ case: serializeCase(updated) });
  } catch (error) {
    console.error("PATCH /api/cases/[id] error:", error);
    return NextResponse.json({ error: "Failed to update case" }, { status: 500 });
  }
}
