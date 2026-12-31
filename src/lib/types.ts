import { z } from "zod";

export const CASE_STATUSES = [
  "RECEIVED",
  "EXTRACTED",
  "UNDER_REVIEW",
  "APPROVED",
  "FOLLOW_UP_REQUIRED",
] as const;

export type CaseStatus = (typeof CASE_STATUSES)[number];

export const CASE_SOURCES = [
  "PHYSICIAN",
  "PATIENT",
  "PHARMACIST",
  "LITERATURE",
  "CLINICAL_TRIAL",
  "REGULATORY",
  "CSV_IMPORT",
  "PDF_UPLOAD",
] as const;

export type CaseSource = (typeof CASE_SOURCES)[number];

export const SERIOUSNESS_LEVELS = ["SERIOUS", "NON_SERIOUS", "UNKNOWN"] as const;
export type SeriousnessLevel = (typeof SERIOUSNESS_LEVELS)[number];

export const DUPLICATE_DISPOSITIONS = [
  "NONE",
  "PENDING_REVIEW",
  "CONFIRMED_NEW",
  "SUSPECTED_DUPLICATE",
  "FOLLOW_UP",
] as const;

export type DuplicateDisposition = (typeof DUPLICATE_DISPOSITIONS)[number];

export const sourceReferenceSchema = z.object({
  field: z.string(),
  quote: z.string(),
});

export const extractedCaseSchema = z.object({
  patientAge: z.number().int().min(0).max(120).nullable(),
  patientGender: z.enum(["Female", "Male", "Other", "Unknown"]).nullable(),
  suspectedMedication: z.string().min(1),
  reportedReaction: z.string().min(1),
  secondaryReactions: z.array(z.string()).default([]),
  eventDate: z.string().nullable(),
  reporterName: z.string().nullable(),
  reporterType: z.string().nullable(),
  reporterContact: z.string().nullable(),
  country: z.string().nullable(),
  seriousness: z.enum(SERIOUSNESS_LEVELS),
  seriousnessCriteria: z.array(z.string()).default([]),
  missingFields: z.array(z.string()).default([]),
  sourceReferences: z.array(sourceReferenceSchema).default([]),
  confidence: z.number().min(0).max(1),
});

export type ExtractedCase = z.infer<typeof extractedCaseSchema>;

export interface SafetyCaseDTO {
  id: string;
  caseNumber: string;
  status: CaseStatus;
  source: CaseSource;
  rawNarrative: string;
  patientAge: number | null;
  patientGender: string | null;
  suspectedMedication: string;
  normalizedMedication: string;
  reportedReaction: string;
  normalizedReaction: string;
  secondaryReactions: string[];
  eventDate: string | null;
  receivedDate: string;
  reporterName: string | null;
  reporterType: string | null;
  reporterContact: string | null;
  country: string | null;
  seriousness: SeriousnessLevel;
  seriousnessCriteria: string[];
  extractionMode: string;
  extractionConfidence: number | null;
  missingFields: string[];
  sourceReferences: Array<{ field: string; quote: string }>;
  duplicateDisposition: DuplicateDisposition;
  linkedCaseId: string | null;
  reviewerNotes: string | null;
  createdAt: string;
  updatedAt: string;
}

export const STATUS_LABELS: Record<CaseStatus, string> = {
  RECEIVED: "Received",
  EXTRACTED: "Extracted",
  UNDER_REVIEW: "Under Review",
  APPROVED: "Approved",
  FOLLOW_UP_REQUIRED: "Follow-up Required",
};

export const SOURCE_LABELS: Record<string, string> = {
  PHYSICIAN: "Physician",
  PATIENT: "Patient",
  PHARMACIST: "Pharmacist",
  LITERATURE: "Literature",
  CLINICAL_TRIAL: "Clinical Trial",
  REGULATORY: "Regulatory",
  CSV_IMPORT: "CSV Import",
  PDF_UPLOAD: "PDF Upload",
};
