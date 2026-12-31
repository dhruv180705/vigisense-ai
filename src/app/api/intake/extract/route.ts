import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { extractSafetyCase } from "@/lib/extraction";
import { prisma } from "@/lib/prisma";
import {
  normalizeMedication,
  normalizeReaction,
  calculateDuplicateScore,
  DUPLICATE_THRESHOLD,
} from "@/lib/duplicate-detection";

const requestSchema = z.object({
  narrative: z.string().min(10, "Narrative must be at least 10 characters."),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = requestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please provide a valid safety report narrative (min 10 characters)." },
        { status: 400 }
      );
    }

    const result = await extractSafetyCase(parsed.data.narrative);
    const normMed = normalizeMedication(result.data.suspectedMedication);
    const normRx = normalizeReaction(result.data.reportedReaction);

    // Preview potential duplicate matches against existing database
    const candidates = await prisma.safetyCase.findMany({
      where: { normalizedMedication: normMed },
      take: 50,
    });

    const previewMatches = candidates
      .map((candidate) => {
        const scoreRes = calculateDuplicateScore(
          {
            id: "preview",
            caseNumber: "NEW-DRAFT",
            suspectedMedication: result.data.suspectedMedication,
            normalizedMedication: normMed,
            reportedReaction: result.data.reportedReaction,
            normalizedReaction: normRx,
            eventDate: result.data.eventDate,
            patientAge: result.data.patientAge,
            patientGender: result.data.patientGender,
            rawNarrative: parsed.data.narrative,
          },
          candidate
        );
        return {
          caseId: candidate.id,
          caseNumber: candidate.caseNumber,
          suspectedMedication: candidate.suspectedMedication,
          reportedReaction: candidate.reportedReaction,
          eventDate: candidate.eventDate,
          patientAge: candidate.patientAge,
          patientGender: candidate.patientGender,
          score: scoreRes.score,
          reasons: scoreRes.reasons,
        };
      })
      .filter((m) => m.score >= DUPLICATE_THRESHOLD)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);

    return NextResponse.json({
      extracted: result.data,
      mode: result.mode,
      modelUsed: result.modelUsed,
      duplicatePreview: previewMatches,
    });
  } catch (error) {
    console.error("POST /api/intake/extract error:", error);
    return NextResponse.json({ error: "Failed to extract safety case information" }, { status: 500 });
  }
}
