import { NextResponse } from "next/server";
import { createClient } from "@/app/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const { personaId } = await request.json();
    const supabase = await createClient();

    // Try to get user, but don't fail if not authenticated
    let userId = null;
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      userId = user?.id || null;
    } catch {
      // User not authenticated - that's fine
    }

    const { data: session, error } = await supabase
      .from("sessions")
      .insert({
        user_id: userId,
        persona_id: personaId,
        started_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) {
      console.error("Session insert error:", error);
      throw error;
    }

    return NextResponse.json({ sessionId: session.id });
  } catch (error) {
    console.error("Failed to create session:", error);
    return NextResponse.json(
      { error: "Failed to create session" },
      { status: 500 },
    );
  }
}
