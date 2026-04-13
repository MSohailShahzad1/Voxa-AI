"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Mic,
  MicOff,
  Play,
  Square,
  Volume2,
  VolumeX,
  Camera,
  Sparkles,
  Zap,
  Activity,
  TrendingUp,
  TrendingDown,
  ArrowLeft,
} from "lucide-react";
import Link from "next/link";
import { useVoiceInput } from "@/app/hooks/useVoiceInput";
import { useVoiceOutput } from "@/app/hooks/useVoiceOutput";
import { useEmotionDetection } from "@/app/hooks/useEmotionDetection";
import ClientOnly from "@/app/components/ClientOnly";
import VideoFeed, { VideoFeedHandle } from "@/app/components/VideoFeed";
import { createClient } from "@/app/lib/supabase/client";

interface ConversationStudioProps {
  personaId: string;
}

export default function ConversationStudio({
  personaId,
}: ConversationStudioProps) {
  const router = useRouter();
  const [isInterviewActive, setIsInterviewActive] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [conversationHistory, setConversationHistory] = useState<
    Array<{ role: "user" | "assistant"; content: string }>
  >([]);
  const [hasMounted, setHasMounted] = useState(false);
  const [silentMode, setSilentMode] = useState(false);
  const [emotionHistory, setEmotionHistory] = useState<
    Array<{ confidence: number; nervousness: number; timestamp: number }>
  >([]);
  const [showVideo, setShowVideo] = useState(true);
  const [lastAnalysis, setLastAnalysis] = useState<{
    fillerCount: number;
    fluencyScore: number;
    suggestion?: string;
  } | null>(null);
  const [persona, setPersona] = useState<{
    name: string;
    context: string;
  } | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [isLoadingPersona, setIsLoadingPersona] = useState(true);

  const isStartingRef = useRef(false);
  const interviewActiveRef = useRef(false);
  const videoFeedRef = useRef<VideoFeedHandle>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const sessionStartTimeRef = useRef<number | null>(null);
  const supabase = createClient();

  // Current emotion values
  const currentConfidence =
    emotionHistory.length > 0
      ? Math.round(emotionHistory[emotionHistory.length - 1].confidence * 100)
      : 0;
  const currentNervousness =
    emotionHistory.length > 0
      ? Math.round(emotionHistory[emotionHistory.length - 1].nervousness * 100)
      : 0;

  // Fetch persona on mount
  useEffect(() => {
    const fetchPersona = async () => {
      try {
        const { data, error } = await supabase
          .from("personas")
          .select("name, context")
          .eq("id", personaId)
          .single();

        if (error) throw error;
        setPersona(data);
      } catch (error) {
        console.error("Failed to fetch persona:", error);
        router.push("/studio");
      } finally {
        setIsLoadingPersona(false);
      }
    };

    fetchPersona();
  }, [personaId, router, supabase]);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  useEffect(() => {
    interviewActiveRef.current = isInterviewActive;
  }, [isInterviewActive]);

  const {
    isListening,
    liveTranscript,
    startListening,
    stopListening,
    resetTranscript,
    error: inputError,
    isSupported: isVoiceInputSupported,
    hasMounted: voiceInputMounted,
  } = useVoiceInput(async (finalText) => {
    if (!interviewActiveRef.current) return;
    await handleUserResponse(finalText);
  });

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop =
        chatContainerRef.current.scrollHeight;
    }
  }, [conversationHistory, liveTranscript]);

  const {
    speak,
    stopSpeaking,
    isSpeaking,
    isSupported: isVoiceOutputSupported,
    hasMounted: voiceOutputMounted,
    voicesLoaded,
  } = useVoiceOutput();

  const {
    isModelLoaded,
    isDetecting,
    emotionData,
    startDetection,
    stopDetection,
    error: emotionError,
  } = useEmotionDetection();

  useEffect(() => {
    if (emotionData) {
      setEmotionHistory((prev) => {
        const newHistory = [
          ...prev,
          {
            confidence: emotionData.confidence,
            nervousness: emotionData.nervousness,
            timestamp: emotionData.timestamp,
          },
        ];
        return newHistory.slice(-60);
      });
    }
  }, [emotionData]);

  useEffect(() => {
    if (
      isInterviewActive &&
      showVideo &&
      isModelLoaded &&
      videoFeedRef.current
    ) {
      const videoElement = videoFeedRef.current.getVideoElement();
      if (videoElement) {
        startDetection(videoElement);
      }
    } else {
      stopDetection();
    }
  }, [
    isInterviewActive,
    showVideo,
    isModelLoaded,
    startDetection,
    stopDetection,
  ]);

  // Save emotion snapshot periodically
  useEffect(() => {
    if (!sessionId || !emotionData) return;

    const saveEmotionSnapshot = async () => {
      try {
        await supabase.from("emotion_snapshots").insert({
          session_id: sessionId,
          confidence: emotionData.confidence,
          nervousness: emotionData.nervousness,
          expressions: emotionData.expressions,
        });
      } catch (error) {
        console.warn("Failed to save emotion snapshot:", error);
      }
    };

    const interval = setInterval(saveEmotionSnapshot, 5000);
    return () => clearInterval(interval);
  }, [sessionId, emotionData, supabase]);

  const handleUserResponse = async (userText: string) => {
    if (!userText.trim() || !interviewActiveRef.current) return;

    setConversationHistory((prev) => [
      ...prev,
      { role: "user", content: userText },
    ]);
    setIsLoading(true);

    // Save user message to Supabase
    if (sessionId) {
      try {
        const fillerCount = countFillerWords(userText);
        await supabase.from("messages").insert({
          session_id: sessionId,
          role: "user",
          content: userText,
          filler_count: fillerCount,
        });
      } catch (error) {
        console.warn("Failed to save user message:", error);
      }
    }

    try {
      const currentEmotion =
        emotionHistory.length > 0
          ? emotionHistory[emotionHistory.length - 1]
          : undefined;

      const response = await fetch("/api/interviewer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transcript: userText,
          history: conversationHistory,
          emotionData: currentEmotion
            ? {
                confidence: currentEmotion.confidence,
                nervousness: currentEmotion.nervousness,
              }
            : undefined,
          personaId,
          sessionId,
        }),
      });

      const data = await response.json();
      const aiResponseText =
        data.response || "That's interesting. Tell me more.";

      setConversationHistory((prev) => [
        ...prev,
        { role: "assistant", content: aiResponseText },
      ]);

      if (data.analysis) {
        setLastAnalysis(data.analysis);
      }

      setIsLoading(false);

      if (interviewActiveRef.current && !silentMode) {
        try {
          await speak(aiResponseText);
          await new Promise((resolve) => setTimeout(resolve, 800));
        } catch (error) {
          console.warn("Speech failed");
        }
      } else {
        await new Promise((resolve) => setTimeout(resolve, 1500));
      }

      if (interviewActiveRef.current) {
        await startListening();
      }
    } catch (error) {
      console.error("Error getting AI response:", error);
      setIsLoading(false);

      const fallbackResponse =
        "I understand. Could you elaborate on that point?";
      setConversationHistory((prev) => [
        ...prev,
        { role: "assistant", content: fallbackResponse },
      ]);

      if (!silentMode) {
        try {
          await speak(fallbackResponse);
        } catch (e) {}
      }

      if (interviewActiveRef.current) {
        setTimeout(() => startListening(), 500);
      }
    }
  };

  const countFillerWords = (text: string): number => {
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
    let count = 0;
    fillerWords.forEach((word) => {
      const regex = new RegExp(`\\b${word}\\b`, "gi");
      const matches = text.match(regex);
      if (matches) count += matches.length;
    });
    return count;
  };

  const createSession = async (): Promise<string | null> => {
    try {
      const response = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ personaId }),
      });
      const data = await response.json();
      return data.sessionId;
    } catch (error) {
      console.error("Failed to create session:", error);
      return null;
    }
  };

  const endSession = async () => {
    if (!sessionId || !sessionStartTimeRef.current) return;

    const durationSeconds = Math.floor(
      (Date.now() - sessionStartTimeRef.current) / 1000,
    );

    const confidenceAvg =
      emotionHistory.length > 0
        ? emotionHistory.reduce((sum, e) => sum + e.confidence, 0) /
          emotionHistory.length
        : 0;

    const nervousnessAvg =
      emotionHistory.length > 0
        ? emotionHistory.reduce((sum, e) => sum + e.nervousness, 0) /
          emotionHistory.length
        : 0;

    const fluencyScores = conversationHistory
      .filter((m) => m.role === "user")
      .map(() => lastAnalysis?.fluencyScore || 7);

    const fluencyAvg =
      fluencyScores.length > 0
        ? fluencyScores.reduce((a, b) => a + b, 0) / fluencyScores.length
        : 7;

    try {
      await fetch(`/api/sessions/${sessionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          durationSeconds,
          fluencyScoreAvg: fluencyAvg,
          confidenceAvg,
          nervousnessAvg,
        }),
      });
    } catch (error) {
      console.error("Failed to end session:", error);
    }
  };

  const startInterview = async () => {
    if (isStartingRef.current) return;
    isStartingRef.current = true;

    // Create new session
    const newSessionId = await createSession();
    if (!newSessionId) {
      console.error("Failed to create session");
      isStartingRef.current = false;
      return;
    }

    setSessionId(newSessionId);
    sessionStartTimeRef.current = Date.now();

    setIsInterviewActive(true);
    interviewActiveRef.current = true;
    setConversationHistory([]);
    setEmotionHistory([]);
    setLastAnalysis(null);

    const greeting = `Hello! I'm ${persona?.name || "your AI assistant"}. ${getGreetingForPersona()}`;
    setConversationHistory([{ role: "assistant", content: greeting }]);

    if (!silentMode) {
      let waitCount = 0;
      while (!voicesLoaded && waitCount < 10) {
        await new Promise((resolve) => setTimeout(resolve, 200));
        waitCount++;
      }
    }

    if (!silentMode) {
      try {
        await speak(greeting);
        await new Promise((resolve) => setTimeout(resolve, 500));
      } catch (error) {
        console.warn("Greeting speech failed");
      }
    }

    if (interviewActiveRef.current) {
      await startListening();
    }

    isStartingRef.current = false;
  };

  const getGreetingForPersona = (): string => {
    const greetings: Record<string, string> = {
      "Technical Interviewer":
        "Tell me about a challenging technical problem you solved recently.",
      "Behavioral Interviewer":
        "Tell me about a time you demonstrated leadership.",
      "Sales Coach": "Try to sell me this pen. I am a skeptical buyer.",
      "Language Tutor": "Tell me about your favorite hobby in English.",
      "Therapist Assistant": "How are you feeling today? What is on your mind?",
      "Debate Partner":
        "What is your stance on remote work versus office work?",
    };
    return (
      greetings[persona?.name || ""] || "How can I help you practice today?"
    );
  };

  const stopInterview = () => {
    interviewActiveRef.current = false;
    setIsInterviewActive(false);
    isStartingRef.current = false;

    stopSpeaking();
    stopListening();
    stopDetection();
    setIsLoading(false);
    setLastAnalysis(null);

    // End session in Supabase
    endSession();
  };

  const toggleInterview = () => {
    if (isInterviewActive) {
      stopInterview();
    } else {
      startInterview();
    }
  };

  const toggleMicrophone = () => {
    if (isListening) {
      stopListening();
    } else if (isInterviewActive) {
      startListening();
    }
  };

  const toggleSilentMode = () => {
    setSilentMode(!silentMode);
    if (!silentMode) {
      stopSpeaking();
    }
  };

  useEffect(() => {
    return () => {
      interviewActiveRef.current = false;
      stopSpeaking();
      stopListening();
      stopDetection();
    };
  }, [stopSpeaking, stopListening, stopDetection]);

  if (!hasMounted || isLoadingPersona) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-950">
        <div className="flex items-center justify-center h-screen">
          <div className="text-center">
            <h1 className="text-3xl font-bold bg-gradient-to-r from-cyan-400 via-violet-400 to-fuchsia-400 text-transparent bg-clip-text animate-pulse">
              {persona?.name || "Loading..."}
            </h1>
            <p className="text-slate-400 mt-4">
              Preparing your conversation...
            </p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-950">
      {/* Animated Background */}
      <div className="fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(56,189,248,0.08)_0%,transparent_50%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_70%,rgba(139,92,246,0.08)_0%,transparent_50%)]" />
        <div className="absolute top-20 left-10 w-72 h-72 bg-cyan-500/10 rounded-full blur-3xl animate-float" />
        <div
          className="absolute bottom-20 right-10 w-96 h-96 bg-violet-500/10 rounded-full blur-3xl animate-float"
          style={{ animationDelay: "-4s" }}
        />
      </div>

      {/* Main Content */}
      <div className="relative z-10 h-screen flex flex-col p-3 md:p-4 lg:p-6">
        {/* Header with back button */}
        <div className="flex-shrink-0 flex items-center justify-between mb-3 md:mb-4">
          <Link
            href="/studio"
            className="flex items-center gap-2 text-slate-400 hover:text-cyan-400 transition-colors"
          >
            <ArrowLeft size={20} />
            <span className="text-sm">Back to Personas</span>
          </Link>
          <div className="text-center">
            <h1 className="text-xl md:text-2xl font-bold bg-gradient-to-r from-cyan-400 to-violet-400 text-transparent bg-clip-text">
              {persona?.name}
            </h1>
          </div>
          <div className="w-20" /> {/* Spacer for centering */}
        </div>

        {/* Main Grid */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-3 md:gap-4 min-h-0">
          {/* Left Panel - Video & Stats */}
          <div className="lg:col-span-4 xl:col-span-3 flex flex-col gap-3 md:gap-4 min-h-0">
            {/* Video Card */}
            <div className="glass-card rounded-xl md:rounded-2xl p-3 md:p-4 flex-shrink-0">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs md:text-sm font-medium text-slate-300 flex items-center gap-1.5">
                  <Camera size={14} className="text-cyan-400" />
                  Camera Feed
                </h3>
                <button
                  onClick={() => setShowVideo(!showVideo)}
                  className={`p-1.5 rounded-lg transition-all duration-200 ${
                    showVideo
                      ? "bg-cyan-500/20 text-cyan-400"
                      : "bg-slate-700/50 text-slate-400"
                  }`}
                >
                  <Camera size={14} />
                </button>
              </div>

              <div className="rounded-lg overflow-hidden ring-1 ring-white/10">
                <VideoFeed
                  ref={videoFeedRef}
                  isActive={isInterviewActive && showVideo}
                />
              </div>

              {!isModelLoaded && isInterviewActive && showVideo && (
                <p className="text-amber-400 text-xs mt-2 animate-pulse">
                  Loading detection...
                </p>
              )}
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-2 gap-2 md:gap-3">
              <div className="glass-card rounded-xl p-3 bg-gradient-to-br from-emerald-500/10 to-cyan-500/10 border-emerald-500/20">
                <div className="flex items-center gap-1.5 mb-1">
                  <TrendingUp size={14} className="text-emerald-400" />
                  <span className="text-xs text-slate-400">Confidence</span>
                </div>
                <p className="text-xl md:text-2xl font-bold text-emerald-400">
                  {currentConfidence}%
                </p>
                <div className="w-full h-1.5 bg-slate-700/50 rounded-full mt-2">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 to-cyan-500 rounded-full transition-all duration-300"
                    style={{ width: `${currentConfidence}%` }}
                  />
                </div>
              </div>

              <div className="glass-card rounded-xl p-3 bg-gradient-to-br from-rose-500/10 to-orange-500/10 border-rose-500/20">
                <div className="flex items-center gap-1.5 mb-1">
                  <TrendingDown size={14} className="text-rose-400" />
                  <span className="text-xs text-slate-400">Nervousness</span>
                </div>
                <p className="text-xl md:text-2xl font-bold text-rose-400">
                  {currentNervousness}%
                </p>
                <div className="w-full h-1.5 bg-slate-700/50 rounded-full mt-2">
                  <div
                    className="h-full bg-gradient-to-r from-rose-500 to-orange-500 rounded-full transition-all duration-300"
                    style={{ width: `${currentNervousness}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Controls */}
            <div className="glass-card rounded-xl p-3 flex-shrink-0">
              <div className="flex items-center justify-center gap-2">
                <button
                  onClick={toggleMicrophone}
                  disabled={!isInterviewActive}
                  className={`p-2.5 md:p-3 rounded-full transition-all duration-200 disabled:opacity-50 ${
                    isListening
                      ? "bg-rose-500/20 text-rose-400 hover:bg-rose-500/30"
                      : "bg-slate-700/50 text-slate-400 hover:bg-slate-600/50"
                  }`}
                >
                  {isListening ? <Mic size={18} /> : <MicOff size={18} />}
                </button>

                <button
                  onClick={toggleSilentMode}
                  className={`p-2.5 md:p-3 rounded-full transition-all duration-200 ${
                    silentMode
                      ? "bg-violet-500/20 text-violet-400"
                      : "bg-slate-700/50 text-slate-400 hover:bg-slate-600/50"
                  }`}
                >
                  {silentMode ? <Volume2 size={18} /> : <VolumeX size={18} />}
                </button>

                <button
                  onClick={toggleInterview}
                  className={`px-4 md:px-6 py-2 md:py-2.5 rounded-full font-medium text-sm transition-all duration-200 flex items-center gap-2 ${
                    isInterviewActive
                      ? "bg-gradient-to-r from-rose-500 to-rose-600 hover:from-rose-600 hover:to-rose-700 text-white"
                      : "bg-gradient-to-r from-cyan-500 to-violet-500 hover:from-cyan-600 hover:to-violet-600 text-white"
                  }`}
                >
                  {isInterviewActive ? (
                    <>
                      <Square size={14} /> End
                    </>
                  ) : (
                    <>
                      <Play size={14} /> Start
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Right Panel - Conversation */}
          <div className="lg:col-span-8 xl:col-span-9 glass-card rounded-xl md:rounded-2xl flex flex-col min-h-0">
            <div className="p-3 md:p-4 border-b border-white/10 flex-shrink-0">
              <h2 className="text-sm md:text-base font-medium flex items-center gap-2">
                <Activity size={16} className="text-cyan-400" />
                <span className="bg-gradient-to-r from-cyan-400 to-violet-400 text-transparent bg-clip-text">
                  Conversation with {persona?.name}
                </span>
                {isInterviewActive && (
                  <span className="ml-auto text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                    LIVE
                  </span>
                )}
              </h2>
            </div>

            {/* Chat Messages */}
            <div
              ref={chatContainerRef}
              className="flex-1 overflow-y-auto p-3 md:p-4 space-y-3 min-h-0"
            >
              {conversationHistory.map((message, index) => (
                <div
                  key={index}
                  className={`flex ${message.role === "assistant" ? "justify-start" : "justify-end"}`}
                >
                  <div
                    className={`max-w-[85%] md:max-w-[75%] p-3 rounded-2xl ${
                      message.role === "assistant"
                        ? "bg-gradient-to-br from-indigo-900/40 to-violet-900/40 border border-indigo-500/30"
                        : "bg-gradient-to-br from-slate-700/40 to-slate-800/40 border border-slate-600/30"
                    }`}
                  >
                    <div className="text-[10px] text-slate-400 mb-1 flex items-center gap-1.5">
                      {message.role === "assistant" ? (
                        <>
                          <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                          {persona?.name}
                        </>
                      ) : (
                        <>
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                          You
                        </>
                      )}
                    </div>
                    <p className="text-sm text-slate-200">{message.content}</p>
                  </div>
                </div>
              ))}

              <ClientOnly>
                {isListening && liveTranscript && (
                  <div className="flex justify-end">
                    <div className="max-w-[85%] md:max-w-[75%] p-3 rounded-2xl bg-slate-700/20 border border-dashed border-emerald-500/30">
                      <div className="text-[10px] text-emerald-400 mb-1 flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        Listening...
                      </div>
                      <p className="text-sm text-slate-300 italic">
                        {liveTranscript}
                      </p>
                    </div>
                  </div>
                )}
              </ClientOnly>

              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-gradient-to-br from-indigo-900/30 to-violet-900/30 border border-indigo-500/30 rounded-2xl p-3">
                    <div className="flex items-center gap-2">
                      <div className="flex gap-1">
                        {[0, 1, 2].map((i) => (
                          <div
                            key={i}
                            className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-bounce"
                            style={{ animationDelay: `${i * 150}ms` }}
                          />
                        ))}
                      </div>
                      <span className="text-xs text-slate-400">
                        {persona?.name} is thinking...
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Feedback Suggestion */}
            {lastAnalysis?.suggestion && (
              <div className="px-3 md:px-4 pb-2 flex-shrink-0">
                <div className="p-2.5 md:p-3 bg-gradient-to-r from-amber-900/20 to-orange-900/20 border border-amber-500/30 rounded-xl">
                  <p className="text-xs md:text-sm text-amber-300 flex items-center gap-2">
                    <span>💡</span>
                    {lastAnalysis.suggestion}
                  </p>
                </div>
              </div>
            )}

            {/* Status Bar */}
            <div className="p-3 md:p-4 border-t border-white/10 flex-shrink-0">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <div
                    className={`w-1.5 h-1.5 rounded-full ${
                      !isInterviewActive
                        ? "bg-slate-500"
                        : isListening
                          ? "bg-emerald-400 animate-pulse"
                          : isSpeaking
                            ? "bg-cyan-400 animate-pulse"
                            : isLoading
                              ? "bg-amber-400 animate-pulse"
                              : "bg-slate-500"
                    }`}
                  />
                  {!isInterviewActive
                    ? "Ready"
                    : isListening
                      ? "Listening"
                      : isSpeaking
                        ? "Speaking"
                        : isLoading
                          ? "Thinking"
                          : "Waiting"}
                </span>
                {isInterviewActive && liveTranscript && (
                  <button
                    onClick={resetTranscript}
                    className="text-cyan-400 hover:text-cyan-300 text-xs"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
