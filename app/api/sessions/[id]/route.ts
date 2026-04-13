import { NextResponse } from "next/server";
import { createClient } from "@/app/lib/supabase/server";

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } },
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const supabase = await createClient();

    const { data, error } = await supabase
      .from("sessions")
      .update({
        ended_at: new Date().toISOString(),
        duration_seconds: body.durationSeconds,
        fluency_score_avg: body.fluencyScoreAvg,
        confidence_avg: body.confidenceAvg,
        nervousness_avg: body.nervousnessAvg,
      })
      .eq("id", id);

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to update session:", error);
    return NextResponse.json(
      { error: "Failed to update session" },
      { status: 500 },
    );
  }
}
