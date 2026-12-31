import assert from "node:assert/strict";
import {
  normalizeMedication,
  normalizeReaction,
  calculateDuplicateScore,
  DUPLICATE_THRESHOLD,
} from "../src/lib/duplicate-detection";
import { extractDeterministic } from "../src/lib/extraction";

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`  PASS  ${name}`);
}

console.log("\nVigiSense AI — Core Business Logic Evaluation\n");

test("normalizes brand names and dosages to canonical INN", () => {
  assert.equal(normalizeMedication("Lipitor 40 mg"), "atorvastatin");
  assert.equal(normalizeMedication("Coumadin 5mg daily"), "warfarin");
  assert.equal(normalizeMedication("Ozempic"), "semaglutide");
  assert.equal(normalizeMedication("Tylenol"), "paracetamol");
});

test("normalizes adverse reaction synonyms", () => {
  assert.equal(normalizeReaction("elevated liver enzymes"), "hepatotoxicity");
  assert.equal(normalizeReaction("Upper GI bleed"), "gi bleeding");
  assert.equal(normalizeReaction("severe muscle pain"), "myalgia");
});

test("flags high-similarity duplicate pair above threshold", () => {
  const score = calculateDuplicateScore(
    {
      id: "1",
      caseNumber: "VS-2026-0001",
      suspectedMedication: "Atorvastatin",
      normalizedMedication: normalizeMedication("Atorvastatin"),
      reportedReaction: "Hepatotoxicity",
      normalizedReaction: normalizeReaction("Hepatotoxicity"),
      eventDate: "2026-12-10",
      patientAge: 58,
      patientGender: "Male",
      rawNarrative: "58yo male on Atorvastatin hospitalized for elevated liver enzymes and myalgia.",
    },
    {
      id: "2",
      caseNumber: "VS-NEW",
      suspectedMedication: "Lipitor 40 mg",
      normalizedMedication: normalizeMedication("Lipitor 40 mg"),
      reportedReaction: "Elevated liver enzymes",
      normalizedReaction: normalizeReaction("Elevated liver enzymes"),
      eventDate: "2026-12-10",
      patientAge: 58,
      patientGender: "Male",
      rawNarrative: "58-year-old male on Lipitor hospitalized for elevated liver enzymes.",
    }
  );
  assert.ok(score.score >= DUPLICATE_THRESHOLD, `Expected >= ${DUPLICATE_THRESHOLD}, got ${score.score}`);
  assert.ok(score.score >= 85, `Expected strong duplicate score >= 85, got ${score.score}`);
  assert.ok(score.reasons.length >= 3);
});

test("scores distinct medication/reaction pairs below threshold", () => {
  const score = calculateDuplicateScore(
    {
      id: "1",
      caseNumber: "VS-2026-0001",
      suspectedMedication: "Atorvastatin",
      normalizedMedication: "atorvastatin",
      reportedReaction: "Hepatotoxicity",
      normalizedReaction: "hepatotoxicity",
      eventDate: "2026-12-10",
      patientAge: 58,
      patientGender: "Male",
    },
    {
      id: "3",
      caseNumber: "VS-2026-0099",
      suspectedMedication: "Amoxicillin",
      normalizedMedication: "amoxicillin",
      reportedReaction: "Skin rash",
      normalizedReaction: "rash",
      eventDate: "2026-08-01",
      patientAge: 29,
      patientGender: "Female",
    }
  );
  assert.ok(score.score < DUPLICATE_THRESHOLD, `Expected < ${DUPLICATE_THRESHOLD}, got ${score.score}`);
});

test("extracts complete narrative accurately with supporting quotes", () => {
  const result = extractDeterministic(
    "A 58-year-old male patient initiated Lipitor 40 mg daily. On 2026-12-10 he developed severe muscle pain and elevated liver enzymes requiring hospitalization. Reported by Dr. Elena Patel (elena.patel@metrohealth.org)."
  );
  assert.equal(result.patientAge, 58);
  assert.equal(result.patientGender, "Male");
  assert.equal(result.suspectedMedication, "Lipitor");
  assert.equal(result.eventDate, "2026-12-10");
  assert.equal(result.seriousness, "SERIOUS");
  assert.ok(result.sourceReferences.length >= 4);
});

test("does not hallucinate missing fields in incomplete narrative", () => {
  const result = extractDeterministic(
    "Patient self-reported experiencing persistent vomiting after increasing Ozempic dose. Unsure of exact event date. No hospitalization."
  );
  assert.equal(result.patientAge, null);
  assert.equal(result.patientGender, null);
  assert.equal(result.eventDate, null);
  assert.equal(result.seriousness, "NON_SERIOUS");
  assert.ok(result.missingFields.includes("patientAge"));
  assert.ok(result.missingFields.includes("eventDate"));
});

console.log(`\nResult: ${passed}/${passed} tests passed.\n`);
