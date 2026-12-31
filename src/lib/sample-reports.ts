export interface SampleReport {
  id: string;
  title: string;
  badge: string;
  source: "PHYSICIAN" | "PATIENT" | "PHARMACIST" | "LITERATURE";
  description: string;
  narrative: string;
}

export const SAMPLE_REPORTS: SampleReport[] = [
  {
    id: "dup-atorvastatin",
    title: "Atorvastatin — Muscle Pain & Elevated Liver Enzymes",
    badge: "Triggers Duplicate Match",
    source: "PHYSICIAN",
    description:
      "Designed to match seeded case VS-2026-0001 during the recruiter walkthrough.",
    narrative:
      "A 58-year-old male patient initiated Lipitor 40 mg daily for hypercholesterolemia in the United States. On 2026-12-10, the patient presented with severe muscle pain and elevated liver enzymes requiring hospitalization for monitoring. Reported by Dr. Elena Patel (elena.patel@metrohealth.org). Follow-up laboratory results are pending.",
  },
  {
    id: "serious-warfarin",
    title: "Warfarin — Upper GI Bleeding",
    badge: "Serious / Complete",
    source: "PHYSICIAN",
    description:
      "Hospitalization case with clear seriousness criteria and complete reporter metadata.",
    narrative:
      "72-year-old female on Coumadin 5 mg daily for atrial fibrillation experienced acute gastrointestinal bleeding on 2026-12-18 and was admitted to the emergency department in Canada. INR was elevated at 4.8. Reported by Dr. Marcus Chen, cardiologist.",
  },
  {
    id: "incomplete-semaglutide",
    title: "Semaglutide — Persistent Vomiting",
    badge: "Missing Fields Warning",
    source: "PATIENT",
    description:
      "Demonstrates how the extractor refuses to hallucinate missing age, gender, and event date.",
    narrative:
      "Patient self-reported experiencing persistent vomiting and abdominal pain shortly after increasing Ozempic dose. Unsure of exact event date. No hospitalization occurred and symptoms resolved spontaneously.",
  },
];
