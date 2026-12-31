import { GoogleGenAI } from "@google/genai";
import { extractedCaseSchema, type ExtractedCase } from "./types";

export interface ExtractionResult {
  data: ExtractedCase;
  mode: "GEMINI_AI" | "DEMO_DETERMINISTIC";
  modelUsed: string;
}

const KNOWN_MEDICATIONS = [
  "Atorvastatin",
  "Lipitor",
  "Metformin",
  "Glucophage",
  "Warfarin",
  "Coumadin",
  "Semaglutide",
  "Ozempic",
  "Wegovy",
  "Lisinopril",
  "Amlodipine",
  "Ibuprofen",
  "Advil",
  "Amoxicillin",
  "Azithromycin",
  "Apixaban",
  "Eliquis",
  "Rivaroxaban",
  "Xarelto",
  "Empagliflozin",
  "Jardiance",
  "Paracetamol",
  "Acetaminophen",
  "Tylenol",
  "Sertraline",
  "Fluoxetine",
  "Omeprazole",
  "Clopidogrel",
  "Plavix",
  "Adalimumab",
  "Humira",
  "Pembrolizumab",
  "Keytruda",
  "Furosemide",
];

const KNOWN_REACTIONS = [
  "elevated liver enzymes",
  "hepatotoxicity",
  "severe muscle pain",
  "myalgia",
  "rhabdomyolysis",
  "gastrointestinal bleeding",
  "upper GI bleeding",
  "GI bleed",
  "anaphylaxis",
  "angioedema",
  "facial swelling",
  "shortness of breath",
  "dyspnea",
  "maculopapular rash",
  "skin rash",
  "rash",
  "acute kidney injury",
  "renal impairment",
  "hypoglycemia",
  "syncope",
  "severe dizziness",
  "dizziness",
  "pancreatitis",
  "nausea and vomiting",
  "persistent vomiting",
  "nausea",
  "abdominal pain",
  "tachycardia",
  "arrhythmia",
  "thromboembolism",
  "severe headache",
];

function findQuote(text: string, term: string): string | null {
  const idx = text.toLowerCase().indexOf(term.toLowerCase());
  if (idx === -1) return null;
  let start = Math.max(0, idx - 24);
  let end = Math.min(text.length, idx + term.length + 36);
  if (start > 0) {
    const nextSpace = text.indexOf(" ", start);
    if (nextSpace !== -1 && nextSpace < idx) start = nextSpace + 1;
  }
  if (end < text.length) {
    const prevSpace = text.lastIndexOf(" ", end);
    if (prevSpace > idx + term.length) end = prevSpace;
  }
  const snippet = text.slice(start, end).trim();
  const prefix = start > 0 ? "…" : "";
  const suffix = end < text.length ? "…" : "";
  return `${prefix}${snippet}${suffix}`;
}

export function extractDeterministic(narrative: string): ExtractedCase {
  const refs: Array<{ field: string; quote: string }> = [];
  const missing: string[] = [];

  // Patient Age
  let patientAge: number | null = null;
  const ageMatch = narrative.match(/\b(\d{1,3})\s*(?:-|\s)?(?:year|yr|y\.?o\.?)(?:s|\s)?(?:-|\s)?(?:old)?\b/i);
  if (ageMatch) {
    const parsed = parseInt(ageMatch[1], 10);
    if (parsed >= 0 && parsed <= 120) {
      patientAge = parsed;
      refs.push({ field: "patientAge", quote: ageMatch[0] });
    }
  } else {
    missing.push("patientAge");
  }

  // Patient Gender
  let patientGender: "Female" | "Male" | "Other" | "Unknown" | null = null;
  if (/\b(female|woman|girl|she|her)\b/i.test(narrative)) {
    patientGender = "Female";
    const m = narrative.match(/\b(female|woman|girl)\b/i);
    if (m) refs.push({ field: "patientGender", quote: findQuote(narrative, m[0]) ?? m[0] });
  } else if (/\b(male|man|boy|he|his)\b/i.test(narrative)) {
    patientGender = "Male";
    const m = narrative.match(/\b(male|man|boy)\b/i);
    if (m) refs.push({ field: "patientGender", quote: findQuote(narrative, m[0]) ?? m[0] });
  } else {
    missing.push("patientGender");
  }

  // Suspected Medication
  let suspectedMedication = "Unspecified medication";
  for (const med of KNOWN_MEDICATIONS) {
    const re = new RegExp(`\\b${med}\\b`, "i");
    const m = narrative.match(re);
    if (m) {
      suspectedMedication = m[0].charAt(0).toUpperCase() + m[0].slice(1);
      const q = findQuote(narrative, m[0]);
      if (q) refs.push({ field: "suspectedMedication", quote: q });
      break;
    }
  }
  if (suspectedMedication === "Unspecified medication") {
    missing.push("suspectedMedication");
  }

  // Reported Reactions
  const matchedReactions: string[] = [];
  for (const rx of KNOWN_REACTIONS) {
    if (narrative.toLowerCase().includes(rx.toLowerCase())) {
      const normalized = rx.charAt(0).toUpperCase() + rx.slice(1);
      if (!matchedReactions.some((e) => e.toLowerCase().includes(rx.toLowerCase()) || rx.toLowerCase().includes(e.toLowerCase()))) {
        matchedReactions.push(normalized);
      }
    }
  }
  const reportedReaction = matchedReactions[0] ?? "Unspecified adverse reaction";
  const secondaryReactions = matchedReactions.slice(1, 4);
  if (matchedReactions[0]) {
    const q = findQuote(narrative, matchedReactions[0]);
    if (q) refs.push({ field: "reportedReaction", quote: q });
  } else {
    missing.push("reportedReaction");
  }

  // Event Date
  let eventDate: string | null = null;
  const isoMatch = narrative.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
  const longDateMatch = narrative.match(
    /\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},?\s+20\d{2}\b/i
  );
  if (isoMatch) {
    eventDate = isoMatch[1];
    refs.push({ field: "eventDate", quote: isoMatch[0] });
  } else if (longDateMatch) {
    const d = new Date(longDateMatch[0]);
    if (!Number.isNaN(d.getTime())) {
      eventDate = d.toISOString().slice(0, 10);
      refs.push({ field: "eventDate", quote: longDateMatch[0] });
    }
  } else {
    missing.push("eventDate");
  }

  // Reporter
  let reporterName: string | null = null;
  let reporterType: string | null = null;
  const drMatch = narrative.match(/\bDr\.?\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?\b/);
  if (drMatch) {
    reporterName = drMatch[0];
    reporterType = "Physician";
    refs.push({ field: "reporterName", quote: drMatch[0] });
  } else if (/\bpharmacist\b/i.test(narrative)) {
    reporterType = "Pharmacist";
  } else if (/\bpatient\s+self[- ]?reported\b/i.test(narrative)) {
    reporterType = "Patient";
  } else {
    missing.push("reporterName");
  }

  let reporterContact: string | null = null;
  const emailMatch = narrative.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  if (emailMatch) {
    reporterContact = emailMatch[0];
    refs.push({ field: "reporterContact", quote: emailMatch[0] });
  }

  // Country
  let country: string | null = null;
  const countryList = ["United States", "India", "United Kingdom", "Germany", "Canada", "Australia", "France", "Japan"];
  for (const c of countryList) {
    if (narrative.toLowerCase().includes(c.toLowerCase())) {
      country = c;
      break;
    }
  }

  // Seriousness criteria (respect simple negations like "no hospitalization")
  const criteria: string[] = [];
  if (
    /\b(hospitaliz\w*|admitted to (?:the )?(?:hospital|er|icu)|emergency department)\b/i.test(narrative) &&
    !/\b(no|without|not)\s+(?:requiring\s+)?(hospitaliz\w*|admitted|emergency)\b/i.test(narrative)
  ) {
    criteria.push("Hospitalization");
  }
  if (/\b(life[- ]threatening|critical condition|icu|intubat\w*)\b/i.test(narrative)) {
    criteria.push("Life-threatening");
  }
  if (/\b(fatal|death|died|deceased)\b/i.test(narrative)) {
    criteria.push("Fatal outcome");
  }
  if (/\b(disabil\w*|permanent impairment|incapacit\w*)\b/i.test(narrative)) {
    criteria.push("Persistent disability");
  }
  if (/\b(congenital|birth defect)\b/i.test(narrative)) {
    criteria.push("Congenital anomaly");
  }
  if (/\b(medically significant|serious|anaphylaxis|rhabdomyolysis|pancreatitis|acute kidney injury|gi bleed\w*)\b/i.test(narrative)) {
    if (criteria.length === 0) criteria.push("Medically significant");
  }

  const seriousness: "SERIOUS" | "NON_SERIOUS" | "UNKNOWN" =
    criteria.length > 0
      ? "SERIOUS"
      : /\b(mild|minor|resolved spontaneously|no hospitalization|non-serious)\b/i.test(narrative)
      ? "NON_SERIOUS"
      : "UNKNOWN";

  if (criteria.length > 0) {
    refs.push({ field: "seriousness", quote: criteria.join(", ") });
  }

  const extractedFieldsCount = [patientAge, patientGender, suspectedMedication !== "Unspecified medication", matchedReactions.length > 0, eventDate, reporterType].filter(Boolean).length;
  const confidence = Math.round((0.52 + extractedFieldsCount * 0.07) * 100) / 100;

  return extractedCaseSchema.parse({
    patientAge,
    patientGender,
    suspectedMedication,
    reportedReaction,
    secondaryReactions,
    eventDate,
    reporterName,
    reporterType,
    reporterContact,
    country,
    seriousness,
    seriousnessCriteria: criteria,
    missingFields: missing,
    sourceReferences: refs,
    confidence: Math.min(0.96, confidence),
  });
}

export async function extractSafetyCase(narrative: string): Promise<ExtractionResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!apiKey) {
    return {
      data: extractDeterministic(narrative),
      mode: "DEMO_DETERMINISTIC",
      modelUsed: "deterministic-rules-v1",
    };
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const prompt = `You are a pharmacovigilance safety case intake assistant.
Extract ONLY explicitly stated facts from the following unstructured safety report narrative.
NEVER hallucinate or guess missing fields — use null if a field is absent, and list absent critical fields in missingFields.
Provide verbatim short supporting quotes in sourceReferences for extracted fields.

Return strictly valid JSON matching this shape:
{
  "patientAge": number | null,
  "patientGender": "Female" | "Male" | "Other" | "Unknown" | null,
  "suspectedMedication": string,
  "reportedReaction": string,
  "secondaryReactions": string[],
  "eventDate": "YYYY-MM-DD" | null,
  "reporterName": string | null,
  "reporterType": string | null,
  "reporterContact": string | null,
  "country": string | null,
  "seriousness": "SERIOUS" | "NON_SERIOUS" | "UNKNOWN",
  "seriousnessCriteria": string[],
  "missingFields": string[],
  "sourceReferences": [{ "field": string, "quote": string }],
  "confidence": number (0 to 1)
}

Report narrative:
"""
${narrative}
"""`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        temperature: 0.1,
      },
    });

    const rawText = response.text ?? "";
    const parsed = JSON.parse(rawText);
    const validated = extractedCaseSchema.parse(parsed);

    return {
      data: validated,
      mode: "GEMINI_AI",
      modelUsed: "gemini-2.5-flash",
    };
  } catch (err) {
    console.warn("Gemini extraction failed, falling back to deterministic demo mode:", err);
    return {
      data: extractDeterministic(narrative),
      mode: "DEMO_DETERMINISTIC",
      modelUsed: "deterministic-fallback-v1",
    };
  }
}
