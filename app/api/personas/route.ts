import { NextResponse } from "next/server";
import { createClient } from "@/app/lib/supabase/server";

export async function GET() {
  try {
    const supabase = await createClient();

    const { data: personas, error } = await supabase
      .from("personas")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;

    return NextResponse.json({ personas });
  } catch (error) {
    console.error("Failed to fetch personas:", error);
    return NextResponse.json(
      { error: "Failed to fetch personas" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const { name, description, context, isPublic } = await request.json();
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { data: persona, error } = await supabase
      .from("personas")
      .insert({
        user_id: user?.id,
        name,
        description,
        context,
        is_public: isPublic || false,
      })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ persona });
  } catch (error) {
    console.error("Failed to create persona:", error);
    return NextResponse.json(
      { error: "Failed to create persona" },
      { status: 500 },
    );
  }
}
