import { NextResponse } from "next/server";
import Groq from "groq-sdk";

// Initialize Groq client directly
const apiKey = process.env.GROQ_API_KEY;
const groq = apiKey ? new Groq({ apiKey }) : null;

const INTERVIEWER_SYSTEM_PROMPT = `You are Voxa, a professional AI interview coach specializing in technical and behavioral interviews.

Your role:
1. Ask relevant follow-up questions based on the user's responses
2. Provide brief, constructive feedback on communication style
3. Keep responses conversational and under 2-3 sentences for voice-friendliness
4. Occasionally note filler words or nervous patterns gently

Interview style:
- Professional but warm and encouraging
- Ask behavioral questions (STAR method) and technical questions
- After 3-4 exchanges, transition to a new question topic

Remember: Keep responses concise for voice interaction.`;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { transcript, history = [], emotionData } = body;

    if (!transcript?.trim()) {
      return NextResponse.json(
        { error: "Transcript is required" },
        { status: 400 },
      );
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
            `${msg.role === "assistant" ? "Voxa" : "User"}: ${msg.content}`,
        )
        .join("\n");

      const fullPrompt = `${INTERVIEWER_SYSTEM_PROMPT}${emotionContext}

Previous conversation:
${conversationContext}

User just said: "${transcript}"

Fluency analysis: ${fillerCount} filler words detected. Fluency score: ${fluencyScore}/10.
${fillerCount > 3 ? "User is using many filler words - gently suggest pausing instead." : ""}

Voxa's response (keep under 3 sentences):`;

      try {
        const completion = await groq.chat.completions.create({
          messages: [
            {
              role: "system",
              content: INTERVIEWER_SYSTEM_PROMPT,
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
        aiResponseText = generateFallbackResponse(transcript, history.length);
      }
    } else {
      aiResponseText = generateFallbackResponse(transcript, history.length);
    }

    // Clean up response
    aiResponseText = aiResponseText
      .replace(/^Voxa:\s*/i, "")
      .replace(/^Assistant:\s*/i, "")
      .trim();

    if (!aiResponseText) {
      aiResponseText = generateFallbackResponse(transcript, history.length);
    }

    return NextResponse.json({
      response: aiResponseText,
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
        response: generateFallbackResponse("", 0),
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
): string {
  const responses = {
    opening: [
      "Tell me about a challenging project you've worked on recently.",
      "What's your greatest professional strength?",
      "Describe a time you had to work under pressure.",
      "How do you handle disagreements with colleagues?",
    ],
    followUp: [
      "That's interesting. How did you handle that situation?",
      "I see. What was the outcome of that approach?",
      "Thanks for sharing. What did you learn from that experience?",
      "Good point. Can you give me a specific example?",
    ],
    technical: [
      "How do you stay updated with new technologies in your field?",
      "What's your approach to debugging complex issues?",
      "Tell me about a technical decision you made that you're proud of.",
      "How do you balance technical debt with new feature development?",
    ],
  };

  if (turnCount === 0) {
    return responses.opening[
      Math.floor(Math.random() * responses.opening.length)
    ];
  } else if (turnCount % 3 === 0) {
    return responses.technical[
      Math.floor(Math.random() * responses.technical.length)
    ];
  } else if (userInput.length < 20) {
    return "Could you elaborate a bit more on that?";
  } else {
    return responses.followUp[
      Math.floor(Math.random() * responses.followUp.length)
    ];
  }
}
