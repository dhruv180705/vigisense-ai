export interface ComparableCase {
  id: string;
  caseNumber: string;
  suspectedMedication: string;
  normalizedMedication: string;
  reportedReaction: string;
  normalizedReaction: string;
  secondaryReactions?: string[] | string | null;
  eventDate: string | null;
  patientAge: number | null;
  patientGender: string | null;
  country?: string | null;
  rawNarrative?: string;
}

export interface DuplicateScoreResult {
  score: number;
  reasons: string[];
  breakdown: {
    medication: number;
    reaction: number;
    date: number;
    demographics: number;
    narrative: number;
  };
}

const MEDICATION_SYNONYMS: Record<string, string> = {
  acetaminophen: "paracetamol",
  tylenol: "paracetamol",
  advil: "ibuprofen",
  motrin: "ibuprofen",
  lipitor: "atorvastatin",
  zocor: "simvastatin",
  glucophage: "metformin",
  coumadin: "warfarin",
  plavix: "clopidogrel",
  ozempic: "semaglutide",
  wegovy: "semaglutide",
  jardiance: "empagliflozin",
  eliquis: "apixaban",
  xarelto: "rivaroxaban",
  humira: "adalimumab",
  keytruda: "pembrolizumab",
  lasix: "furosemide",
  prinivil: "lisinopril",
  zestril: "lisinopril",
  norvasc: "amlodipine",
  amoxil: "amoxicillin",
  zithromax: "azithromycin",
  prilosec: "omeprazole",
  nexium: "esomeprazole",
  prozac: "fluoxetine",
  zoloft: "sertraline",
};

const REACTION_SYNONYMS: Record<string, string> = {
  "elevated liver enzymes": "hepatotoxicity",
  "liver enzyme elevation": "hepatotoxicity",
  "increased alt": "hepatotoxicity",
  "hepatic injury": "hepatotoxicity",
  "muscle pain": "myalgia",
  "muscle aches": "myalgia",
  "skin rash": "rash",
  "cutaneous rash": "rash",
  "maculopapular rash": "rash",
  "shortness of breath": "dyspnea",
  "difficulty breathing": "dyspnea",
  "gastrointestinal bleed": "gi bleeding",
  "gastrointestinal bleeding": "gi bleeding",
  "gi bleed": "gi bleeding",
  "upper gi bleed": "gi bleeding",
  "low blood sugar": "hypoglycemia",
  "high blood sugar": "hyperglycemia",
  "kidney injury": "acute kidney injury",
  "renal impairment": "acute kidney injury",
  "severe dizziness": "dizziness",
  "feeling faint": "syncope",
  "fainting": "syncope",
  "allergic reaction": "anaphylaxis",
  "swelling of throat": "angioedema",
  "facial swelling": "angioedema",
  "blood clot": "thromboembolism",
  "stomach pain": "abdominal pain",
  "irregular heartbeat": "arrhythmia",
  "rapid heart rate": "tachycardia",
};

export function normalizeMedication(input: string): string {
  const cleaned = input
    .toLowerCase()
    .replace(/\b\d+(\.\d+)?\s*(mg|mcg|g|ml|iu|units?)\b/gi, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (MEDICATION_SYNONYMS[cleaned]) return MEDICATION_SYNONYMS[cleaned];
  const tokens = cleaned.split(" ").filter(Boolean);
  for (const token of tokens) {
    if (MEDICATION_SYNONYMS[token]) return MEDICATION_SYNONYMS[token];
  }
  return cleaned || input.toLowerCase().trim();
}

export function normalizeReaction(input: string): string {
  const cleaned = input
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (REACTION_SYNONYMS[cleaned]) return REACTION_SYNONYMS[cleaned];
  for (const [phrase, canonical] of Object.entries(REACTION_SYNONYMS)) {
    if (cleaned.includes(phrase)) return canonical;
  }
  return cleaned || input.toLowerCase().trim();
}

function tokenize(text: string): Set<string> {
  const stopWords = new Set([
    "the", "and", "for", "with", "that", "this", "from", "was", "were",
    "has", "had", "have", "been", "after", "before", "into", "patient",
    "reported", "case", "day", "days", "dose", "mg", "old", "year", "years",
  ]);
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length > 2 && !stopWords.has(t))
  );
}

export function jaccardSimilarity(a: string, b: string): number {
  const setA = tokenize(a);
  const setB = tokenize(b);
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  for (const item of setA) {
    if (setB.has(item)) intersection++;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

function diceSimilarity(a: string, b: string): number {
  const s1 = a.toLowerCase().replace(/\s+/g, "");
  const s2 = b.toLowerCase().replace(/\s+/g, "");
  if (s1 === s2) return 1;
  if (s1.length < 2 || s2.length < 2) return 0;
  const bigrams = new Map<string, number>();
  for (let i = 0; i < s1.length - 1; i++) {
    const bg = s1.slice(i, i + 2);
    bigrams.set(bg, (bigrams.get(bg) ?? 0) + 1);
  }
  let matches = 0;
  for (let i = 0; i < s2.length - 1; i++) {
    const bg = s2.slice(i, i + 2);
    const count = bigrams.get(bg) ?? 0;
    if (count > 0) {
      bigrams.set(bg, count - 1);
      matches++;
    }
  }
  return (2 * matches) / (s1.length + s2.length - 2);
}

function dateProximityScore(dateA: string | null, dateB: string | null): { ratio: number; diffDays: number | null } {
  if (!dateA || !dateB) return { ratio: 0, diffDays: null };
  const tA = new Date(dateA).getTime();
  const tB = new Date(dateB).getTime();
  if (Number.isNaN(tA) || Number.isNaN(tB)) return { ratio: 0, diffDays: null };
  const diffDays = Math.abs(Math.round((tA - tB) / (1000 * 60 * 60 * 24)));
  if (diffDays === 0) return { ratio: 1, diffDays };
  if (diffDays <= 3) return { ratio: 0.9, diffDays };
  if (diffDays <= 7) return { ratio: 0.75, diffDays };
  if (diffDays <= 14) return { ratio: 0.55, diffDays };
  if (diffDays <= 30) return { ratio: 0.3, diffDays };
  return { ratio: 0, diffDays };
}

export function calculateDuplicateScore(a: ComparableCase, b: ComparableCase): DuplicateScoreResult {
  const reasons: string[] = [];

  // 1. Medication similarity (weight: 35)
  const medExact = a.normalizedMedication === b.normalizedMedication;
  const medRatio = medExact
    ? 1
    : Math.max(
        diceSimilarity(a.normalizedMedication, b.normalizedMedication),
        jaccardSimilarity(a.suspectedMedication, b.suspectedMedication)
      );
  const medicationScore = medRatio * 35;
  if (medExact) {
    reasons.push(`Same normalized medication (${a.normalizedMedication})`);
  } else if (medRatio >= 0.65) {
    reasons.push(`Similar medication names (${a.suspectedMedication} / ${b.suspectedMedication})`);
  }

  // 2. Reaction similarity (weight: 30)
  const rxExact = a.normalizedReaction === b.normalizedReaction;
  const rxRatio = rxExact
    ? 1
    : Math.max(
        diceSimilarity(a.normalizedReaction, b.normalizedReaction),
        jaccardSimilarity(a.reportedReaction, b.reportedReaction)
      );
  const reactionScore = rxRatio * 30;
  if (rxExact) {
    reasons.push(`Matching normalized reaction (${a.normalizedReaction})`);
  } else if (rxRatio >= 0.55) {
    reasons.push(`Closely related adverse reactions`);
  }

  // 3. Event date proximity (weight: 15)
  const { ratio: dateRatio, diffDays } = dateProximityScore(a.eventDate, b.eventDate);
  const dateScore = dateRatio * 15;
  if (diffDays === 0) {
    reasons.push(`Identical event date (${a.eventDate})`);
  } else if (diffDays !== null && diffDays <= 14) {
    reasons.push(`Event dates within ${diffDays} day${diffDays === 1 ? "" : "s"}`);
  }

  // 4. Demographics (weight: 12)
  let demoScore = 0;
  if (a.patientAge !== null && b.patientAge !== null) {
    const ageDiff = Math.abs(a.patientAge - b.patientAge);
    if (ageDiff === 0) {
      demoScore += 7;
      reasons.push(`Exact patient age match (${a.patientAge} yrs)`);
    } else if (ageDiff <= 2) {
      demoScore += 4.5;
      reasons.push(`Patient age within ${ageDiff} years`);
    }
  }
  if (
    a.patientGender &&
    b.patientGender &&
    a.patientGender.toLowerCase() !== "unknown" &&
    a.patientGender.toLowerCase() === b.patientGender.toLowerCase()
  ) {
    demoScore += 5;
    reasons.push(`Matching patient gender (${a.patientGender})`);
  }

  // 5. Narrative token overlap (weight: 8)
  const narrativeRatio =
    a.rawNarrative && b.rawNarrative ? jaccardSimilarity(a.rawNarrative, b.rawNarrative) : 0;
  const narrativeScore = narrativeRatio * 8;
  if (narrativeRatio >= 0.25) {
    reasons.push(`Significant narrative overlap (${Math.round(narrativeRatio * 100)}%)`);
  }

  const total = Math.min(
    100,
    Math.round((medicationScore + reactionScore + dateScore + demoScore + narrativeScore) * 10) / 10
  );

  return {
    score: total,
    reasons,
    breakdown: {
      medication: Math.round(medicationScore * 10) / 10,
      reaction: Math.round(reactionScore * 10) / 10,
      date: Math.round(dateScore * 10) / 10,
      demographics: Math.round(demoScore * 10) / 10,
      narrative: Math.round(narrativeScore * 10) / 10,
    },
  };
}

export const DUPLICATE_THRESHOLD = 62;
