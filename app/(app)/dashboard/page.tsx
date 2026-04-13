"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/app/lib/supabase/client";
import { Calendar, Clock, TrendingUp, Award } from "lucide-react";

interface SessionStats {
  totalSessions: number;
  totalMinutes: number;
  avgConfidence: number;
  avgFluency: number;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<SessionStats>({
    totalSessions: 0,
    totalMinutes: 0,
    avgConfidence: 0,
    avgFluency: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const supabase = createClient();

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const { data: sessions, error } = await supabase
          .from("sessions")
          .select("duration_seconds, confidence_avg, fluency_score_avg")
          .not("ended_at", "is", null);

        if (error) throw error;

        if (sessions && sessions.length > 0) {
          const totalMinutes = Math.floor(
            sessions.reduce((sum, s) => sum + (s.duration_seconds || 0), 0) /
              60,
          );

          const avgConfidence =
            sessions.reduce((sum, s) => sum + (s.confidence_avg || 0), 0) /
            sessions.length;
          const avgFluency =
            sessions.reduce((sum, s) => sum + (s.fluency_score_avg || 0), 0) /
            sessions.length;

          setStats({
            totalSessions: sessions.length,
            totalMinutes,
            avgConfidence: Math.round(avgConfidence * 100),
            avgFluency: Math.round(avgFluency * 10) / 10,
          });
        }
      } catch (error) {
        console.error("Failed to fetch stats:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchStats();
  }, [supabase]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-950">
      <div className="container mx-auto px-4 py-8 md:py-12">
        <h1 className="text-3xl md:text-4xl font-bold text-white mb-8">
          Dashboard
        </h1>

        {isLoading ? (
          <div className="flex justify-center py-20">
            <div className="flex gap-1">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce"
                  style={{ animationDelay: `${i * 150}ms` }}
                />
              ))}
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              <div className="glass-card rounded-xl p-5">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-lg bg-cyan-500/20 flex items-center justify-center">
                    <Calendar className="w-5 h-5 text-cyan-400" />
                  </div>
                  <span className="text-slate-400 text-sm">Total Sessions</span>
                </div>
                <p className="text-3xl font-bold text-white">
                  {stats.totalSessions}
                </p>
              </div>

              <div className="glass-card rounded-xl p-5">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-lg bg-violet-500/20 flex items-center justify-center">
                    <Clock className="w-5 h-5 text-violet-400" />
                  </div>
                  <span className="text-slate-400 text-sm">Total Minutes</span>
                </div>
                <p className="text-3xl font-bold text-white">
                  {stats.totalMinutes}
                </p>
              </div>

              <div className="glass-card rounded-xl p-5">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                    <TrendingUp className="w-5 h-5 text-emerald-400" />
                  </div>
                  <span className="text-slate-400 text-sm">Avg Confidence</span>
                </div>
                <p className="text-3xl font-bold text-emerald-400">
                  {stats.avgConfidence}%
                </p>
              </div>

              <div className="glass-card rounded-xl p-5">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-lg bg-amber-500/20 flex items-center justify-center">
                    <Award className="w-5 h-5 text-amber-400" />
                  </div>
                  <span className="text-slate-400 text-sm">Avg Fluency</span>
                </div>
                <p className="text-3xl font-bold text-amber-400">
                  {stats.avgFluency}/10
                </p>
              </div>
            </div>

            {stats.totalSessions === 0 && (
              <div className="glass-card rounded-xl p-12 text-center">
                <p className="text-slate-400 mb-4">No sessions yet</p>
                <a
                  href="/studio"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-cyan-500 to-violet-500 text-white font-medium hover:from-cyan-600 hover:to-violet-600 transition-all duration-300"
                >
                  Start Your First Conversation
                </a>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
