import { PrismaClient } from "@prisma/client";
import {
  normalizeMedication,
  normalizeReaction,
  calculateDuplicateScore,
  DUPLICATE_THRESHOLD,
} from "../src/lib/duplicate-detection";

const prisma = new PrismaClient();

const MEDICATIONS = [
  { name: "Atorvastatin", reactionPool: ["Myalgia", "Elevated liver enzymes", "Hepatotoxicity", "Abdominal pain"] },
  { name: "Warfarin", reactionPool: ["GI bleeding", "Upper GI bleeding", "Bruising", "Syncope"] },
  { name: "Semaglutide", reactionPool: ["Nausea and vomiting", "Abdominal pain", "Pancreatitis", "Dizziness"] },
  { name: "Metformin", reactionPool: ["Nausea", "Abdominal pain", "Hypoglycemia", "Dizziness"] },
  { name: "Lisinopril", reactionPool: ["Angioedema", "Dry cough", "Dizziness", "Acute kidney injury"] },
  { name: "Amoxicillin", reactionPool: ["Skin rash", "Maculopapular rash", "Anaphylaxis", "Nausea"] },
  { name: "Apixaban", reactionPool: ["GI bleeding", "Syncope", "Dizziness", "Anemia"] },
  { name: "Ibuprofen", reactionPool: ["GI bleeding", "Acute kidney injury", "Abdominal pain", "Rash"] },
  { name: "Empagliflozin", reactionPool: ["Dizziness", "Acute kidney injury", "Hypoglycemia", "Dyspnea"] },
  { name: "Pembrolizumab", reactionPool: ["Hepatotoxicity", "Rash", "Dyspnea", "Pneumonitis"] },
];

const SOURCES = ["PHYSICIAN", "PATIENT", "PHARMACIST", "LITERATURE", "CLINICAL_TRIAL", "REGULATORY"] as const;
const STATUSES = ["APPROVED", "APPROVED", "UNDER_REVIEW", "EXTRACTED", "FOLLOW_UP_REQUIRED", "RECEIVED"] as const;
const COUNTRIES = ["United States", "India", "United Kingdom", "Germany", "Canada", "Australia"];
const REPORTERS = [
  "Dr. Sarah Lin",
  "Dr. Rajesh Nair",
  "Dr. Marcus Chen",
  "Dr. Elena Patel",
  "Dr. Hannah Weber",
  "Dr. David Okafor",
  "PharmD Mei Zhou",
  "Dr. Priya Sharma",
];

function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

async function main() {
  const existingCount = await prisma.safetyCase.count();
  if (existingCount > 0 && process.env.FORCE_SEED !== "1") {
    console.log(`Database already contains ${existingCount} safety cases — skipping seed.`);
    return;
  }

  console.log("Resetting existing VigiSense seed data...");
  await prisma.duplicateMatch.deleteMany();
  await prisma.auditEvent.deleteMany();
  await prisma.safetyCase.deleteMany();

  const rand = seededRandom(42);
  const baseNow = new Date("2026-12-30T10:00:00Z");

  // Curated flagship cases (first 6) for recruiter demo & duplicate showcases
  const curatedCases = [
    {
      caseNumber: "VS-2026-0001",
      status: "UNDER_REVIEW",
      source: "PHYSICIAN",
      rawNarrative:
        "58-year-old male patient receiving Atorvastatin 40 mg daily in the United States developed hepatotoxicity and severe myalgia on 2026-12-10. Patient was hospitalized for liver function monitoring and CK evaluation. Reported by Dr. Elena Patel (elena.patel@metrohealth.org).",
      patientAge: 58,
      patientGender: "Male",
      suspectedMedication: "Atorvastatin",
      reportedReaction: "Hepatotoxicity",
      secondaryReactions: ["Myalgia"],
      eventDate: "2026-12-10",
      receivedDate: new Date("2026-12-12T09:15:00Z"),
      reporterName: "Dr. Elena Patel",
      reporterType: "Physician",
      reporterContact: "elena.patel@metrohealth.org",
      country: "United States",
      seriousness: "SERIOUS",
      seriousnessCriteria: ["Hospitalization", "Medically significant"],
      extractionMode: "GEMINI_AI",
      extractionConfidence: 0.94,
      missingFields: [],
      sourceReferences: [
        { field: "patientAge", quote: "58-year-old male" },
        { field: "suspectedMedication", quote: "Atorvastatin 40 mg daily" },
        { field: "reportedReaction", quote: "developed hepatotoxicity and severe myalgia" },
        { field: "eventDate", quote: "2026-12-10" },
        { field: "seriousness", quote: "hospitalized for liver function monitoring" },
      ],
      duplicateDisposition: "NONE",
    },
    {
      caseNumber: "VS-2026-0002",
      status: "UNDER_REVIEW",
      source: "PHARMACIST",
      rawNarrative:
        "A 67-year-old female on Coumadin 5 mg daily experienced upper GI bleeding on 2026-12-08 and required emergency department admission. Reported by hospital pharmacist in Canada.",
      patientAge: 67,
      patientGender: "Female",
      suspectedMedication: "Coumadin",
      reportedReaction: "Upper GI bleeding",
      secondaryReactions: [],
      eventDate: "2026-12-08",
      receivedDate: new Date("2026-12-09T14:20:00Z"),
      reporterName: "PharmD Mei Zhou",
      reporterType: "Pharmacist",
      reporterContact: null,
      country: "Canada",
      seriousness: "SERIOUS",
      seriousnessCriteria: ["Hospitalization"],
      extractionMode: "DEMO_DETERMINISTIC",
      extractionConfidence: 0.88,
      missingFields: ["reporterContact"],
      sourceReferences: [
        { field: "suspectedMedication", quote: "Coumadin 5 mg daily" },
        { field: "reportedReaction", quote: "upper GI bleeding" },
      ],
      duplicateDisposition: "PENDING_REVIEW",
    },
    {
      caseNumber: "VS-2026-0003",
      status: "EXTRACTED",
      source: "PHYSICIAN",
      rawNarrative:
        "67-year-old female taking Warfarin 5 mg for atrial fibrillation presented with gastrointestinal bleeding on 2026-12-09. Admitted to hospital for stabilization. Reported by Dr. Marcus Chen.",
      patientAge: 67,
      patientGender: "Female",
      suspectedMedication: "Warfarin",
      reportedReaction: "Gastrointestinal bleeding",
      secondaryReactions: [],
      eventDate: "2026-12-09",
      receivedDate: new Date("2026-12-10T11:05:00Z"),
      reporterName: "Dr. Marcus Chen",
      reporterType: "Physician",
      reporterContact: null,
      country: "Canada",
      seriousness: "SERIOUS",
      seriousnessCriteria: ["Hospitalization", "Life-threatening"],
      extractionMode: "DEMO_DETERMINISTIC",
      extractionConfidence: 0.91,
      missingFields: ["reporterContact"],
      sourceReferences: [
        { field: "suspectedMedication", quote: "Warfarin 5 mg" },
        { field: "reportedReaction", quote: "gastrointestinal bleeding" },
      ],
      duplicateDisposition: "PENDING_REVIEW",
    },
    {
      caseNumber: "VS-2026-0004",
      status: "FOLLOW_UP_REQUIRED",
      source: "PATIENT",
      rawNarrative:
        "Patient reported facial swelling and difficulty breathing after taking Lisinopril. Exact onset date and patient age were not provided in the initial web form.",
      patientAge: null,
      patientGender: null,
      suspectedMedication: "Lisinopril",
      reportedReaction: "Angioedema",
      secondaryReactions: ["Dyspnea"],
      eventDate: null,
      receivedDate: new Date("2026-12-15T16:40:00Z"),
      reporterName: null,
      reporterType: "Patient",
      reporterContact: null,
      country: "United Kingdom",
      seriousness: "SERIOUS",
      seriousnessCriteria: ["Medically significant"],
      extractionMode: "DEMO_DETERMINISTIC",
      extractionConfidence: 0.66,
      missingFields: ["patientAge", "patientGender", "eventDate", "reporterName"],
      sourceReferences: [
        { field: "suspectedMedication", quote: "taking Lisinopril" },
        { field: "reportedReaction", quote: "facial swelling and difficulty breathing" },
      ],
      duplicateDisposition: "NONE",
    },
    {
      caseNumber: "VS-2026-0005",
      status: "UNDER_REVIEW",
      source: "LITERATURE",
      rawNarrative:
        "Literature case report: 49-year-old female treated with Ozempic experienced acute pancreatitis and persistent vomiting on 2026-12-03. Hospitalized for 4 days in Germany.",
      patientAge: 49,
      patientGender: "Female",
      suspectedMedication: "Ozempic",
      reportedReaction: "Pancreatitis",
      secondaryReactions: ["Persistent vomiting"],
      eventDate: "2026-12-03",
      receivedDate: new Date("2026-12-06T08:00:00Z"),
      reporterName: "Dr. Hannah Weber",
      reporterType: "Physician",
      reporterContact: null,
      country: "Germany",
      seriousness: "SERIOUS",
      seriousnessCriteria: ["Hospitalization"],
      extractionMode: "GEMINI_AI",
      extractionConfidence: 0.93,
      missingFields: ["reporterContact"],
      sourceReferences: [
        { field: "suspectedMedication", quote: "treated with Ozempic" },
        { field: "reportedReaction", quote: "acute pancreatitis" },
      ],
      duplicateDisposition: "PENDING_REVIEW",
    },
    {
      caseNumber: "VS-2026-0006",
      status: "RECEIVED",
      source: "REGULATORY",
      rawNarrative:
        "Follow-up regulatory feed: 49-year-old female on Semaglutide developed pancreatitis with persistent vomiting on 2026-12-04 in Germany. Hospitalization confirmed.",
      patientAge: 49,
      patientGender: "Female",
      suspectedMedication: "Semaglutide",
      reportedReaction: "Pancreatitis",
      secondaryReactions: ["Persistent vomiting"],
      eventDate: "2026-12-04",
      receivedDate: new Date("2026-12-07T12:30:00Z"),
      reporterName: "Dr. Hannah Weber",
      reporterType: "Physician",
      reporterContact: null,
      country: "Germany",
      seriousness: "SERIOUS",
      seriousnessCriteria: ["Hospitalization"],
      extractionMode: "DEMO_DETERMINISTIC",
      extractionConfidence: 0.89,
      missingFields: ["reporterContact"],
      sourceReferences: [
        { field: "suspectedMedication", quote: "on Semaglutide" },
        { field: "reportedReaction", quote: "developed pancreatitis" },
      ],
      duplicateDisposition: "PENDING_REVIEW",
    },
  ];

  const createdCases = [];

  for (const c of curatedCases) {
    const created = await prisma.safetyCase.create({
      data: {
        caseNumber: c.caseNumber,
        status: c.status,
        source: c.source,
        rawNarrative: c.rawNarrative,
        patientAge: c.patientAge,
        patientGender: c.patientGender,
        suspectedMedication: c.suspectedMedication,
        normalizedMedication: normalizeMedication(c.suspectedMedication),
        reportedReaction: c.reportedReaction,
        normalizedReaction: normalizeReaction(c.reportedReaction),
        secondaryReactions: JSON.stringify(c.secondaryReactions),
        eventDate: c.eventDate,
        receivedDate: c.receivedDate,
        reporterName: c.reporterName,
        reporterType: c.reporterType,
        reporterContact: c.reporterContact,
        country: c.country,
        seriousness: c.seriousness,
        seriousnessCriteria: JSON.stringify(c.seriousnessCriteria),
        extractionMode: c.extractionMode,
        extractionConfidence: c.extractionConfidence,
        missingFields: JSON.stringify(c.missingFields),
        sourceReferences: JSON.stringify(c.sourceReferences),
        duplicateDisposition: c.duplicateDisposition,
      },
    });
    createdCases.push(created);

    await prisma.auditEvent.createMany({
      data: [
        {
          caseId: created.id,
          action: "CASE_RECEIVED",
          actor: "Intake Pipeline",
          details: `Ingested from ${c.source} channel.`,
          createdAt: c.receivedDate,
        },
        {
          caseId: created.id,
          action: "AI_EXTRACTION_COMPLETED",
          actor: c.extractionMode === "GEMINI_AI" ? "Gemini 2.5 Flash" : "Deterministic Extractor",
          details: `Structured extraction completed (${Math.round((c.extractionConfidence ?? 0.85) * 100)}% confidence).`,
          createdAt: new Date(c.receivedDate.getTime() + 1000 * 60 * 5),
        },
      ],
    });
  }

  // Generate 102 additional synthetic cases (total = 108)
  for (let i = 7; i <= 108; i++) {
    const med = MEDICATIONS[Math.floor(rand() * MEDICATIONS.length)];
    const reaction = med.reactionPool[Math.floor(rand() * med.reactionPool.length)];
    const source = SOURCES[Math.floor(rand() * SOURCES.length)];
    const status = STATUSES[Math.floor(rand() * STATUSES.length)];
    const country = COUNTRIES[Math.floor(rand() * COUNTRIES.length)];
    const reporter = REPORTERS[Math.floor(rand() * REPORTERS.length)];
    const daysAgo = Math.floor(rand() * 165); // spread over ~5.5 months
    const receivedDate = new Date(baseNow.getTime() - daysAgo * 24 * 60 * 60 * 1000);
    const eventOffset = Math.floor(rand() * 10) + 1;
    const eventDateObj = new Date(receivedDate.getTime() - eventOffset * 24 * 60 * 60 * 1000);
    const isIncomplete = i % 11 === 0;
    const age = isIncomplete ? null : Math.floor(rand() * 64) + 22;
    const gender = isIncomplete ? null : rand() > 0.48 ? "Female" : "Male";
    const eventDate = isIncomplete ? null : eventDateObj.toISOString().slice(0, 10);

    const seriousKeywords = ["GI bleeding", "Upper GI bleeding", "Hepatotoxicity", "Anaphylaxis", "Angioedema", "Pancreatitis", "Acute kidney injury"];
    const isSerious = seriousKeywords.includes(reaction) || rand() < 0.22;
    const seriousness = isIncomplete && !isSerious ? "UNKNOWN" : isSerious ? "SERIOUS" : "NON_SERIOUS";
    const criteria = isSerious
      ? rand() > 0.5
        ? ["Hospitalization", "Medically significant"]
        : ["Medically significant"]
      : [];

    const missingFields: string[] = [];
    if (age === null) missingFields.push("patientAge");
    if (gender === null) missingFields.push("patientGender");
    if (eventDate === null) missingFields.push("eventDate");
    if (isIncomplete) missingFields.push("reporterContact");

    const caseNumber = `VS-2026-${String(i).padStart(4, "0")}`;
    const narrative = isIncomplete
      ? `Spontaneous report via ${source.toLowerCase()} describing ${reaction.toLowerCase()} associated with ${med.name}. Patient demographics and exact onset date were not supplied in the initial submission.`
      : `${age}-year-old ${gender?.toLowerCase()} patient treated with ${med.name} in ${country} experienced ${reaction.toLowerCase()} on ${eventDate}. ${isSerious ? "Case met seriousness criteria and required clinical intervention or hospitalization." : "Symptoms were mild to moderate and resolved with monitoring."} Reported by ${reporter}.`;

    const created = await prisma.safetyCase.create({
      data: {
        caseNumber,
        status,
        source,
        rawNarrative: narrative,
        patientAge: age,
        patientGender: gender,
        suspectedMedication: med.name,
        normalizedMedication: normalizeMedication(med.name),
        reportedReaction: reaction,
        normalizedReaction: normalizeReaction(reaction),
        secondaryReactions: "[]",
        eventDate,
        receivedDate,
        reporterName: isIncomplete ? null : reporter,
        reporterType: source === "PATIENT" ? "Patient" : source === "PHARMACIST" ? "Pharmacist" : "Physician",
        reporterContact: isIncomplete ? null : `${reporter.toLowerCase().replace(/[^a-z]/g, ".")}@clinical-mail.org`,
        country,
        seriousness,
        seriousnessCriteria: JSON.stringify(criteria),
        extractionMode: i % 3 === 0 ? "GEMINI_AI" : "DEMO_DETERMINISTIC",
        extractionConfidence: isIncomplete ? 0.64 : Math.round((0.82 + rand() * 0.14) * 100) / 100,
        missingFields: JSON.stringify(missingFields),
        sourceReferences: JSON.stringify([
          { field: "suspectedMedication", quote: med.name },
          { field: "reportedReaction", quote: reaction },
        ]),
        duplicateDisposition: "NONE",
      },
    });
    createdCases.push(created);

    await prisma.auditEvent.create({
      data: {
        caseId: created.id,
        action: "CASE_RECEIVED",
        actor: "Intake Pipeline",
        details: `Synthetic safety report ingested (${source}).`,
        createdAt: receivedDate,
      },
    });
  }

  // Compute duplicate matches across curated + high-overlap pairs
  let matchCount = 0;
  for (let i = 0; i < createdCases.length; i++) {
    for (let j = i + 1; j < createdCases.length; j++) {
      const a = createdCases[i];
      const b = createdCases[j];
      if (a.normalizedMedication !== b.normalizedMedication) continue;
      const result = calculateDuplicateScore(a, b);
      if (result.score >= DUPLICATE_THRESHOLD && matchCount < 18) {
        await prisma.duplicateMatch.create({
          data: {
            caseAId: a.id,
            caseBId: b.id,
            score: result.score,
            reasons: JSON.stringify(result.reasons),
            status: "OPEN",
          },
        });
        matchCount++;
      }
    }
  }

  console.log(`Seeded ${createdCases.length} safety cases and ${matchCount} duplicate match pairs.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
