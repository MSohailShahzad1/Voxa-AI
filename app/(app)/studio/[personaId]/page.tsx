"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import ConversationStudio from "@/app/components/ConversationStudio";

export default function StudioSessionPage() {
  const params = useParams();
  const personaId = params.personaId as string;
  const [persona, setPersona] = useState<any>(null);

  useEffect(() => {
    // TODO: Fetch persona from Supabase
    console.log("Loading persona:", personaId);
  }, [personaId]);

  return <ConversationStudio personaId={personaId} />;
}
