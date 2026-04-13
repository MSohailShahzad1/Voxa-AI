"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, ArrowRight, Mic, Video, Brain } from "lucide-react";
import { createClient } from "@/app/lib/supabase/client";

interface Persona {
  id: string;
  name: string;
  description: string;
  is_public: boolean;
}

export default function StudioPage() {
  const router = useRouter();
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [selectedPersona, setSelectedPersona] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const supabase = createClient();

  useEffect(() => {
    const fetchPersonas = async () => {
      try {
        const { data, error } = await supabase
          .from("personas")
          .select("id, name, description, is_public")
          .order("created_at", { ascending: false });

        if (error) throw error;
        setPersonas(data || []);
      } catch (error) {
        console.error("Failed to fetch personas:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchPersonas();
  }, [supabase]);

  const handleStartSession = () => {
    if (selectedPersona) {
      router.push(`/studio/${selectedPersona}`);
    }
  };

  const getPersonaIcon = (name: string): string => {
    const icons: Record<string, string> = {
      Technical: "💻",
      Behavioral: "👔",
      Sales: "💼",
      Language: "🗣️",
      Therapist: "🧠",
      Debate: "⚖️",
    };

    for (const [key, icon] of Object.entries(icons)) {
      if (name.includes(key)) return icon;
    }
    return "🤖";
  };

  const getPersonaColor = (name: string): string => {
    const colors: Record<string, string> = {
      Technical: "from-blue-500 to-cyan-500",
      Behavioral: "from-violet-500 to-purple-500",
      Sales: "from-emerald-500 to-teal-500",
      Language: "from-orange-500 to-amber-500",
      Therapist: "from-rose-500 to-pink-500",
      Debate: "from-indigo-500 to-blue-500",
    };

    for (const [key, color] of Object.entries(colors)) {
      if (name.includes(key)) return color;
    }
    return "from-cyan-500 to-violet-500";
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-950 flex items-center justify-center">
        <div className="text-center">
          <div className="flex gap-1 justify-center mb-4">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce"
                style={{ animationDelay: `${i * 150}ms` }}
              />
            ))}
          </div>
          <p className="text-slate-400">Loading personas...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-950">
      <div className="container mx-auto px-4 py-8 md:py-12">
        <div className="text-center mb-8 md:mb-12">
          <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold bg-gradient-to-r from-cyan-400 via-violet-400 to-fuchsia-400 text-transparent bg-clip-text mb-4">
            Choose Your AI Persona
          </h1>
          <p className="text-slate-400 text-sm md:text-base max-w-2xl mx-auto">
            Select a persona to practice with. Each persona has unique
            conversation styles and feedback approaches.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 mb-8">
          {personas.map((persona) => (
            <button
              key={persona.id}
              onClick={() => setSelectedPersona(persona.id)}
              className={`relative p-5 md:p-6 rounded-2xl text-left transition-all duration-300 ${
                selectedPersona === persona.id
                  ? "glass-card border-cyan-500/50 shadow-lg shadow-cyan-500/20 scale-[1.02]"
                  : "glass-card hover:scale-[1.01]"
              }`}
            >
              <div className="flex items-start gap-4">
                <div
                  className={`w-12 h-12 rounded-xl bg-gradient-to-br ${getPersonaColor(persona.name)} flex items-center justify-center text-2xl shadow-lg`}
                >
                  {getPersonaIcon(persona.name)}
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-lg text-white mb-1">
                    {persona.name}
                  </h3>
                  <p className="text-sm text-slate-400">
                    {persona.description}
                  </p>
                  {persona.is_public && (
                    <span className="inline-block mt-2 text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
                      Template
                    </span>
                  )}
                </div>
              </div>

              {selectedPersona === persona.id && (
                <div className="absolute top-3 right-3">
                  <div className="w-5 h-5 bg-cyan-500 rounded-full flex items-center justify-center">
                    <svg
                      className="w-3 h-3 text-white"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </div>
                </div>
              )}
            </button>
          ))}
        </div>

        <div className="mb-8">
          <button className="w-full p-5 md:p-6 rounded-2xl glass-card border-dashed border-2 border-slate-600 hover:border-cyan-500/50 transition-all duration-300 group">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-slate-700/50 group-hover:bg-cyan-500/20 flex items-center justify-center transition-colors">
                <Sparkles className="w-6 h-6 text-slate-400 group-hover:text-cyan-400" />
              </div>
              <div className="flex-1 text-left">
                <h3 className="font-semibold text-lg text-white mb-1">
                  Create Custom Persona
                </h3>
                <p className="text-sm text-slate-400">
                  Design your own AI persona with custom instructions and
                  behavior
                </p>
              </div>
              <ArrowRight className="w-5 h-5 text-slate-400 group-hover:text-cyan-400 group-hover:translate-x-1 transition-all" />
            </div>
          </button>
        </div>

        <div className="flex justify-center">
          <button
            onClick={handleStartSession}
            disabled={!selectedPersona}
            className={`px-8 py-4 rounded-full font-semibold text-lg transition-all duration-300 flex items-center gap-3 ${
              selectedPersona
                ? "bg-gradient-to-r from-cyan-500 to-violet-500 text-white hover:from-cyan-600 hover:to-violet-600 shadow-lg shadow-cyan-500/30 hover:scale-105"
                : "bg-slate-700/50 text-slate-400 cursor-not-allowed"
            }`}
          >
            <Mic size={20} />
            Start Conversation
          </button>
        </div>

        <div className="mt-12 md:mt-16 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="text-center p-4">
            <div className="w-10 h-10 mx-auto mb-3 rounded-lg bg-cyan-500/20 flex items-center justify-center">
              <Mic className="w-5 h-5 text-cyan-400" />
            </div>
            <h4 className="font-medium text-white mb-1">Voice Interaction</h4>
            <p className="text-xs text-slate-400">
              Natural conversations with real-time responses
            </p>
          </div>
          <div className="text-center p-4">
            <div className="w-10 h-10 mx-auto mb-3 rounded-lg bg-violet-500/20 flex items-center justify-center">
              <Video className="w-5 h-5 text-violet-400" />
            </div>
            <h4 className="font-medium text-white mb-1">Emotion Detection</h4>
            <p className="text-xs text-slate-400">
              Real-time confidence tracking
            </p>
          </div>
          <div className="text-center p-4">
            <div className="w-10 h-10 mx-auto mb-3 rounded-lg bg-fuchsia-500/20 flex items-center justify-center">
              <Brain className="w-5 h-5 text-fuchsia-400" />
            </div>
            <h4 className="font-medium text-white mb-1">Smart Feedback</h4>
            <p className="text-xs text-slate-400">
              Fluency analysis and personalized tips
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
