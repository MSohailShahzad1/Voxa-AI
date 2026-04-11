"use client";

import { useState, useEffect, useRef } from "react";
import { ErrorBoundary } from "./components/ErrorBoundary";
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
} from "lucide-react";
import { useVoiceInput } from "./hooks/useVoiceInput";
import { useVoiceOutput } from "./hooks/useVoiceOutput";
import { useEmotionDetection } from "./hooks/useEmotionDetection";
import ClientOnly from "./components/ClientOnly";
import VideoFeed, { VideoFeedHandle } from "./components/VideoFeed";

export default function Home() {
  const [isInterviewActive, setIsInterviewActive] = useState(false);
  const [aiResponse, setAiResponse] = useState("");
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

  const isStartingRef = useRef(false);
  const interviewActiveRef = useRef(false);
  const videoFeedRef = useRef<VideoFeedHandle>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  // Current emotion values for real-time display
  const currentConfidence =
    emotionHistory.length > 0
      ? Math.round(emotionHistory[emotionHistory.length - 1].confidence * 100)
      : 0;
  const currentNervousness =
    emotionHistory.length > 0
      ? Math.round(emotionHistory[emotionHistory.length - 1].nervousness * 100)
      : 0;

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

  const handleUserResponse = async (userText: string) => {
    if (!userText.trim() || !interviewActiveRef.current) return;

    setConversationHistory((prev) => [
      ...prev,
      { role: "user", content: userText },
    ]);
    setIsLoading(true);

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
        }),
      });

      const data = await response.json();
      const aiResponseText =
        data.response || "That's interesting. Tell me more.";

      setAiResponse(aiResponseText);
      setConversationHistory((prev) => [
        ...prev,
        { role: "assistant", content: aiResponseText },
      ]);

      if (data.analysis) {
        setLastAnalysis(data.analysis);
      }

      // FIRST: Set loading to false BEFORE speaking
      // This ensures the loading indicator disappears immediately
      setIsLoading(false);

      // THEN: Speak if not in silent mode
      if (interviewActiveRef.current && !silentMode) {
        try {
          // Speak and WAIT for it to complete
          await speak(aiResponseText);

          // Additional safety: Wait a bit after speech ends
          // This prevents cutting off the last part of speech
          await new Promise((resolve) => setTimeout(resolve, 800));
        } catch (error) {
          console.warn("Speech failed or was interrupted");
        }
      } else {
        // If silent mode, just wait a bit for reading time
        await new Promise((resolve) => setTimeout(resolve, 1500));
      }

      // Only start listening if interview is still active
      if (interviewActiveRef.current) {
        await startListening();
      }
    } catch (error) {
      console.error("Error getting AI response:", error);

      // IMPORTANT: Set loading to false in error case too
      setIsLoading(false);

      const fallbackResponse =
        "I understand. Could you elaborate on that point?";
      setAiResponse(fallbackResponse);
      setConversationHistory((prev) => [
        ...prev,
        { role: "assistant", content: fallbackResponse },
      ]);

      if (!silentMode) {
        try {
          await speak(fallbackResponse);
          await new Promise((resolve) => setTimeout(resolve, 800));
        } catch (e) {}
      }

      if (interviewActiveRef.current) {
        setTimeout(() => startListening(), 500);
      }
    }
    // Removed finally block - we handle setIsLoading(false) in both try and catch
  };

  const startInterview = async () => {
    if (isStartingRef.current) return;
    isStartingRef.current = true;

    setIsInterviewActive(true);
    interviewActiveRef.current = true;
    setConversationHistory([]);
    setEmotionHistory([]);
    setLastAnalysis(null);

    const greeting =
      "Hello! I'm Voxa, your AI interview coach. Tell me about a challenging project you worked on recently.";
    setAiResponse(greeting);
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

  const stopInterview = () => {
    console.log("🛑 Stopping interview...");

    // Set flags first
    interviewActiveRef.current = false;
    setIsInterviewActive(false);
    isStartingRef.current = false;

    // Stop detection FIRST
    stopDetection();

    // Small delay then stop everything else
    setTimeout(() => {
      stopSpeaking();
      stopListening();

      // Force stop any camera stream
      const video = videoFeedRef.current?.getVideoElement();
      if (video && video.srcObject) {
        const stream = video.srcObject as MediaStream;
        stream?.getTracks().forEach((track) => {
          track.stop();
          console.log("📹 Track stopped:", track.kind);
        });
        video.srcObject = null;
      }

      setIsLoading(false);
      setLastAnalysis(null);
    }, 100);
  };

  // Also update toggleInterview to preserve video state
  const toggleInterview = () => {
    if (isInterviewActive) {
      stopInterview();
      // Don't set showVideo to false - let user decide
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

  if (!hasMounted) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-950">
        <div className="flex items-center justify-center h-screen">
          <div className="text-center">
            <h1 className="text-5xl font-bold bg-gradient-to-r from-cyan-400 via-violet-400 to-fuchsia-400 text-transparent bg-clip-text animate-pulse">
              Voxa AI
            </h1>
            <p className="text-slate-400 mt-4">Loading your voice coach...</p>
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
        <div
          className="absolute inset-0 opacity-[0.02]"
          style={{
            backgroundImage: `linear-gradient(rgba(56,189,248,0.3) 1px, transparent 1px),
                            linear-gradient(90deg, rgba(56,189,248,0.3) 1px, transparent 1px)`,
            backgroundSize: "60px 60px",
          }}
        />
      </div>

      {/* Main Content */}
      <div className="relative z-10 h-screen flex flex-col p-3 md:p-4 lg:p-6">
        {/* Header - Compact */}
        <div className="flex-shrink-0 text-center mb-3 md:mb-4">
          <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold bg-gradient-to-r from-cyan-400 via-violet-400 to-fuchsia-400 text-transparent bg-clip-text inline-block">
            Voxa AI
          </h1>
          <p className="text-slate-400 text-xs md:text-sm flex items-center justify-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 md:w-4 md:h-4 text-amber-400" />
            AI Voice Interview Coach
            <Sparkles className="w-3.5 h-3.5 md:w-4 md:h-4 text-amber-400" />
          </p>
        </div>

        {/* Main Grid - Takes remaining height */}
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
                <ErrorBoundary>
                  <VideoFeed
                    ref={videoFeedRef}
                    isActive={isInterviewActive && showVideo}
                  />
                </ErrorBoundary>
              </div>

              {!isModelLoaded && isInterviewActive && showVideo && (
                <p className="text-amber-400 text-xs mt-2 animate-pulse">
                  Loading detection...
                </p>
              )}
            </div>

            {/* Stats Cards - Horizontal on mobile, stacked on desktop */}
            <div className="grid grid-cols-2 gap-2 md:gap-3">
              {/* Confidence Card */}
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

              {/* Nervousness Card */}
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

            {/* Status Indicators */}
            <div className="glass-card rounded-xl p-3 flex-shrink-0">
              <div className="flex items-center justify-around">
                {[
                  { label: "Listen", active: isListening, color: "emerald" },
                  { label: "Speak", active: isSpeaking, color: "cyan" },
                  { label: "Emotion", active: isDetecting, color: "violet" },
                ].map((item) => (
                  <div key={item.label} className="text-center">
                    <div className="relative">
                      <div
                        className={`w-2.5 h-2.5 rounded-full mx-auto transition-all duration-300 ${
                          item.active
                            ? `bg-${item.color}-400 shadow-lg shadow-${item.color}-500/50`
                            : "bg-slate-600"
                        }`}
                      >
                        {item.active && (
                          <div
                            className={`absolute inset-0 rounded-full bg-${item.color}-400 animate-ping opacity-75`}
                          />
                        )}
                      </div>
                    </div>
                    <span className="text-[10px] text-slate-500 mt-0.5 block">
                      {item.label}
                    </span>
                  </div>
                ))}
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

            {/* Tips - Hidden on small screens */}
            <div className="hidden lg:block glass-card rounded-xl p-3 flex-shrink-0">
              <h4 className="text-xs font-medium text-cyan-400 flex items-center gap-1.5 mb-2">
                <Zap size={12} />
                Pro Tips
              </h4>
              <ul className="text-[11px] text-slate-400 space-y-1">
                <li className="flex gap-1.5">
                  <span className="text-cyan-400">•</span>Speak clearly
                </li>
                <li className="flex gap-1.5">
                  <span className="text-cyan-400">•</span>Eye contact with
                  camera
                </li>
                <li className="flex gap-1.5">
                  <span className="text-cyan-400">•</span>Pause when done
                </li>
              </ul>
            </div>
          </div>

          {/* Right Panel - Conversation */}
          <div className="lg:col-span-8 xl:col-span-9 glass-card rounded-xl md:rounded-2xl flex flex-col min-h-0">
            <div className="p-3 md:p-4 border-b border-white/10 flex-shrink-0">
              <h2 className="text-sm md:text-base font-medium flex items-center gap-2">
                <Activity size={16} className="text-cyan-400" />
                <span className="bg-gradient-to-r from-cyan-400 to-violet-400 text-transparent bg-clip-text">
                  Live Conversation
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
                          Voxa AI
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
                        Thinking...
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
