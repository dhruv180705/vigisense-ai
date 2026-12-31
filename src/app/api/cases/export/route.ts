import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { escapeCsvCell } from "@/lib/utils";

export async function GET() {
  try {
    const cases = await prisma.safetyCase.findMany({ orderBy: { receivedDate: "desc" } });
    const headers = [
      "Case Number",
      "Status",
      "Source",
      "Suspected Medication",
      "Reported Reaction",
      "Seriousness",
      "Patient Age",
      "Patient Gender",
      "Event Date",
      "Received Date",
      "Reporter",
      "Country",
      "Extraction Mode",
      "Duplicate Disposition",
    ];
    const rows = cases.map((c) => [
      c.caseNumber,
      c.status,
      c.source,
      c.suspectedMedication,
      c.reportedReaction,
      c.seriousness,
      c.patientAge ?? "",
      c.patientGender ?? "",
      c.eventDate ?? "",
      c.receivedDate.toISOString().slice(0, 10),
      c.reporterName ?? "",
      c.country ?? "",
      c.extractionMode,
      c.duplicateDisposition,
    ]);

    const csv = [headers.join(","), ...rows.map((r) => r.map(escapeCsvCell).join(","))].join("\n");

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="vigisense-safety-cases.csv"',
      },
    });
  } catch (error) {
    console.error("CSV export error:", error);
    return NextResponse.json({ error: "Failed to export cases" }, { status: 500 });
  }
}
