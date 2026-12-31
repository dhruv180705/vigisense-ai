import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { serializeCase } from "@/lib/serializers";
import {
  normalizeMedication,
  normalizeReaction,
  calculateDuplicateScore,
  DUPLICATE_THRESHOLD,
} from "@/lib/duplicate-detection";

const createCaseSchema = z.object({
  source: z.string().default("PHYSICIAN"),
  status: z.string().default("EXTRACTED"),
  rawNarrative: z.string().min(5),
  patientAge: z.number().int().min(0).max(120).nullable().optional(),
  patientGender: z.string().nullable().optional(),
  suspectedMedication: z.string().min(1),
  reportedReaction: z.string().min(1),
  secondaryReactions: z.array(z.string()).optional().default([]),
  eventDate: z.string().nullable().optional(),
  reporterName: z.string().nullable().optional(),
  reporterType: z.string().nullable().optional(),
  reporterContact: z.string().nullable().optional(),
  country: z.string().nullable().optional(),
  seriousness: z.enum(["SERIOUS", "NON_SERIOUS", "UNKNOWN"]).default("UNKNOWN"),
  seriousnessCriteria: z.array(z.string()).optional().default([]),
  extractionMode: z.string().default("MANUAL"),
  extractionConfidence: z.number().nullable().optional(),
  missingFields: z.array(z.string()).optional().default([]),
  sourceReferences: z.array(z.object({ field: z.string(), quote: z.string() })).optional().default([]),
});

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search")?.trim() ?? "";
    const status = searchParams.get("status");
    const source = searchParams.get("source");
    const seriousness = searchParams.get("seriousness");
    const sortBy = searchParams.get("sortBy") ?? "receivedDate";
    const sortDir = searchParams.get("sortDir") === "asc" ? "asc" : "desc";

    const where: Record<string, unknown> = {};
    if (status && status !== "ALL") where.status = status;
    if (source && source !== "ALL") where.source = source;
    if (seriousness && seriousness !== "ALL") where.seriousness = seriousness;
    if (search) {
      where.OR = [
        { caseNumber: { contains: search, mode: "insensitive" } },
        { suspectedMedication: { contains: search, mode: "insensitive" } },
        { normalizedMedication: { contains: search.toLowerCase(), mode: "insensitive" } },
        { reportedReaction: { contains: search, mode: "insensitive" } },
        { rawNarrative: { contains: search, mode: "insensitive" } },
        { reporterName: { contains: search, mode: "insensitive" } },
        { country: { contains: search, mode: "insensitive" } },
      ];
    }

    const allowedSorts = new Set(["caseNumber", "receivedDate", "suspectedMedication", "reportedReaction", "status", "seriousness"]);
    const orderField = allowedSorts.has(sortBy) ? sortBy : "receivedDate";

    const cases = await prisma.safetyCase.findMany({
      where,
      orderBy: { [orderField]: sortDir },
    });

    return NextResponse.json({
      cases: cases.map(serializeCase),
      total: cases.length,
    });
  } catch (error) {
    console.error("GET /api/cases error:", error);
    return NextResponse.json({ error: "Failed to fetch safety cases" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = createCaseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid case payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const count = await prisma.safetyCase.count();
    const caseNumber = `VS-2026-${String(count + 1).padStart(4, "0")}`;
    const normMed = normalizeMedication(data.suspectedMedication);
    const normRx = normalizeReaction(data.reportedReaction);

    const created = await prisma.safetyCase.create({
      data: {
        caseNumber,
        status: data.status,
        source: data.source,
        rawNarrative: data.rawNarrative,
        patientAge: data.patientAge ?? null,
        patientGender: data.patientGender ?? null,
        suspectedMedication: data.suspectedMedication,
        normalizedMedication: normMed,
        reportedReaction: data.reportedReaction,
        normalizedReaction: normRx,
        secondaryReactions: JSON.stringify(data.secondaryReactions),
        eventDate: data.eventDate ?? null,
        reporterName: data.reporterName ?? null,
        reporterType: data.reporterType ?? null,
        reporterContact: data.reporterContact ?? null,
        country: data.country ?? null,
        seriousness: data.seriousness,
        seriousnessCriteria: JSON.stringify(data.seriousnessCriteria),
        extractionMode: data.extractionMode,
        extractionConfidence: data.extractionConfidence ?? null,
        missingFields: JSON.stringify(data.missingFields),
        sourceReferences: JSON.stringify(data.sourceReferences),
        duplicateDisposition: "NONE",
      },
    });

    await prisma.auditEvent.create({
      data: {
        caseId: created.id,
        action: "CASE_CREATED",
        actor: data.extractionMode === "GEMINI_AI" ? "Analyst + Gemini AI" : data.extractionMode === "DEMO_DETERMINISTIC" ? "Analyst + Demo Extractor" : "Safety Analyst",
        details: `Created case ${caseNumber} for ${data.suspectedMedication} / ${data.reportedReaction}.`,
      },
    });

    // Run duplicate detection against existing cases with same normalized medication
    const candidates = await prisma.safetyCase.findMany({
      where: {
        id: { not: created.id },
        normalizedMedication: normMed,
      },
    });

    const matchesCreated = [];
    for (const candidate of candidates) {
      const result = calculateDuplicateScore(created, candidate);
      if (result.score >= DUPLICATE_THRESHOLD) {
        const match = await prisma.duplicateMatch.create({
          data: {
            caseAId: candidate.id,
            caseBId: created.id,
            score: result.score,
            reasons: JSON.stringify(result.reasons),
            status: "OPEN",
          },
        });
        matchesCreated.push({
          id: match.id,
          matchedCaseId: candidate.id,
          matchedCaseNumber: candidate.caseNumber,
          score: result.score,
          reasons: result.reasons,
        });
      }
    }

    if (matchesCreated.length > 0) {
      await prisma.safetyCase.update({
        where: { id: created.id },
        data: { duplicateDisposition: "PENDING_REVIEW" },
      });
      await prisma.auditEvent.create({
        data: {
          caseId: created.id,
          action: "DUPLICATE_FLAGGED",
          actor: "Duplicate Detection Engine",
          details: `Flagged ${matchesCreated.length} potential duplicate match(es) (top score ${matchesCreated.sort((a, b) => b.score - a.score)[0].score.toFixed(1)}%).`,
        },
      });
    }

    const refreshed = await prisma.safetyCase.findUniqueOrThrow({ where: { id: created.id } });

    return NextResponse.json(
      {
        case: serializeCase(refreshed),
        duplicateMatches: matchesCreated,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/cases error:", error);
    return NextResponse.json({ error: "Failed to create safety case" }, { status: 500 });
  }
}
