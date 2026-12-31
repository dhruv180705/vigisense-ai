import type { SafetyCase } from "@prisma/client";
import type { SafetyCaseDTO, CaseStatus, CaseSource, SeriousnessLevel, DuplicateDisposition } from "./types";
import { safeJsonParse } from "./utils";

export function serializeCase(c: SafetyCase): SafetyCaseDTO {
  return {
    id: c.id,
    caseNumber: c.caseNumber,
    status: c.status as CaseStatus,
    source: c.source as CaseSource,
    rawNarrative: c.rawNarrative,
    patientAge: c.patientAge,
    patientGender: c.patientGender,
    suspectedMedication: c.suspectedMedication,
    normalizedMedication: c.normalizedMedication,
    reportedReaction: c.reportedReaction,
    normalizedReaction: c.normalizedReaction,
    secondaryReactions: safeJsonParse<string[]>(c.secondaryReactions, []),
    eventDate: c.eventDate,
    receivedDate: c.receivedDate.toISOString(),
    reporterName: c.reporterName,
    reporterType: c.reporterType,
    reporterContact: c.reporterContact,
    country: c.country,
    seriousness: c.seriousness as SeriousnessLevel,
    seriousnessCriteria: safeJsonParse<string[]>(c.seriousnessCriteria, []),
    extractionMode: c.extractionMode,
    extractionConfidence: c.extractionConfidence,
    missingFields: safeJsonParse<string[]>(c.missingFields, []),
    sourceReferences: safeJsonParse<Array<{ field: string; quote: string }>>(c.sourceReferences, []),
    duplicateDisposition: c.duplicateDisposition as DuplicateDisposition,
    linkedCaseId: c.linkedCaseId,
    reviewerNotes: c.reviewerNotes,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  };
}
