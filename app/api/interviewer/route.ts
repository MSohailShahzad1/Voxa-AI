import { NextResponse } from "next/server";
import Groq from "groq-sdk";
import { createClient } from "@/app/lib/supabase/server";

// Initialize Groq client
const apiKey = process.env.GROQ_API_KEY;
const groq = apiKey ? new Groq({ apiKey }) : null;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      transcript,
      history = [],
      emotionData,
      personaId,
      sessionId,
    } = body;

    if (!transcript?.trim()) {
      return NextResponse.json(
        { error: "Transcript is required" },
        { status: 400 },
      );
    }

    // Fetch persona context from Supabase
    let systemPrompt = `You are a helpful AI assistant. Keep responses under 3 sentences for voice conversation.`;
    let personaName = "Assistant";

    if (personaId) {
      const supabase = await createClient();
      const { data: persona, error } = await supabase
        .from("personas")
        .select("name, context")
        .eq("id", personaId)
        .single();

      if (!error && persona) {
        systemPrompt = persona.context;
        personaName = persona.name;
        console.log(`🎭 Using persona: ${personaName}`);
      } else {
        console.warn("Persona not found, using default");
      }
    }

    // Build emotion context
    let emotionContext = "";
    if (emotionData) {
      const conf = Math.round(emotionData.confidence * 100);
      const nerv = Math.round(emotionData.nervousness * 100);

      if (nerv > 50) {
        emotionContext = `\nNote: User appears nervous (${nerv}%). Be extra encouraging.`;
      } else if (conf > 70) {
        emotionContext = `\nNote: User appears confident (${conf}%). You can ask more challenging follow-ups.`;
      }
    }

    // Count filler words for analysis
    const fillerWords = [
      "um",
      "uh",
      "like",
      "you know",
      "sort of",
      "kind of",
      "basically",
      "actually",
    ];
    let fillerCount = 0;
    fillerWords.forEach((word) => {
      const regex = new RegExp(`\\b${word}\\b`, "gi");
      const matches = transcript.match(regex);
      if (matches) fillerCount += matches.length;
    });

    const wordCount = transcript.split(/\s+/).length;
    const fluencyScore = Math.max(
      0,
      Math.min(10, 10 - Math.floor(fillerCount * 1.5)),
    );

    let aiResponseText = "";

    if (groq) {
      // Build conversation history for context
      const conversationContext = history
        .slice(-6)
        .map(
          (msg: any) =>
            `${msg.role === "assistant" ? personaName : "User"}: ${msg.content}`,
        )
        .join("\n");

      const fullPrompt = `${systemPrompt}${emotionContext}

Previous conversation:
${conversationContext}

User just said: "${transcript}"

Fluency analysis: ${fillerCount} filler words detected. Fluency score: ${fluencyScore}/10.
${fillerCount > 3 ? "User is using many filler words - gently suggest pausing instead." : ""}

${personaName}'s response (keep under 3 sentences):`;

      try {
        const completion = await groq.chat.completions.create({
          messages: [
            {
              role: "system",
              content: systemPrompt,
            },
            {
              role: "user",
              content: fullPrompt,
            },
          ],
          model: "llama-3.3-70b-versatile",
          temperature: 0.7,
          max_tokens: 150,
          top_p: 0.9,
        });

        aiResponseText = completion.choices[0]?.message?.content || "";
      } catch (groqError: any) {
        console.error("Groq API error:", groqError?.message || groqError);
        aiResponseText = generateFallbackResponse(
          transcript,
          history.length,
          personaName,
        );
      }
    } else {
      aiResponseText = generateFallbackResponse(
        transcript,
        history.length,
        personaName,
      );
    }

    // Clean up response
    aiResponseText = aiResponseText
      .replace(new RegExp(`^${personaName}:\\s*`, "i"), "")
      .replace(/^Assistant:\s*/i, "")
      .trim();

    if (!aiResponseText) {
      aiResponseText = generateFallbackResponse(
        transcript,
        history.length,
        personaName,
      );
    }

    // Save message to Supabase if sessionId provided
    if (sessionId) {
      try {
        const supabase = await createClient();
        await supabase.from("messages").insert({
          session_id: sessionId,
          role: "assistant",
          content: aiResponseText,
          filler_count: 0,
          fluency_score: fluencyScore,
        });
      } catch (dbError) {
        console.warn("Failed to save message:", dbError);
      }
    }

    return NextResponse.json({
      response: aiResponseText,
      personaName,
      analysis: {
        fillerCount,
        wordCount,
        fluencyScore,
        suggestion:
          fillerCount > 3
            ? 'Try pausing briefly instead of using filler words like "um" or "like".'
            : fillerCount > 1
              ? "You used a few filler words. Practice pausing instead."
              : undefined,
      },
    });
  } catch (error: any) {
    console.error("Interviewer API error:", error?.message || error);

    return NextResponse.json(
      {
        response: generateFallbackResponse("", 0, "Assistant"),
        personaName: "Assistant",
        analysis: { fillerCount: 0, wordCount: 0, fluencyScore: 5 },
      },
      { status: 200 },
    );
  }
}

// Smart fallback response generator
function generateFallbackResponse(
  userInput: string,
  turnCount: number,
  personaName: string,
): string {
  const responses = {
    opening: [
      `Hello! I'm ${personaName}. Tell me about what brings you here today.`,
      `Hi there! I'm ${personaName}. What would you like to talk about?`,
      `Welcome! I'm ${personaName}. How can I help you practice today?`,
    ],
    followUp: [
      "That's interesting. Can you tell me more about that?",
      "I see. How did that make you feel?",
      "Thanks for sharing. What happened next?",
      "Good point. Could you elaborate on that?",
    ],
    closing: [
      "You're doing great. Let's continue.",
      "Excellent. What else would you like to discuss?",
      "I understand better now. Shall we move on?",
    ],
  };

  if (turnCount === 0) {
    return responses.opening[
      Math.floor(Math.random() * responses.opening.length)
    ];
  } else if (userInput.length < 20) {
    return "Could you elaborate a bit more on that?";
  } else {
    return responses.followUp[
      Math.floor(Math.random() * responses.followUp.length)
    ];
  }
}
