import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { runCopilotQuery } from "@/lib/copilot";

const requestSchema = z.object({
  query: z.string().min(2).max(500),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = requestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Please enter a valid question." }, { status: 400 });
    }
    const response = await runCopilotQuery(parsed.data.query);
    return NextResponse.json(response);
  } catch (error) {
    console.error("POST /api/copilot error:", error);
    return NextResponse.json({ error: "Failed to query Safety Copilot" }, { status: 500 });
  }
}
