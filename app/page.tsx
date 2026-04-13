import Link from "next/link";
import { Sparkles, Mic, Video, Brain, ArrowRight } from "lucide-react";

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-950">
      {/* Hero Section */}
      <section className="container mx-auto px-4 py-20 md:py-32">
        <div className="text-center max-w-4xl mx-auto">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-cyan-500/10 border border-cyan-500/30 mb-8">
            <Sparkles className="w-4 h-4 text-cyan-400" />
            <span className="text-sm text-cyan-400">
              AI-Powered Conversation Practice
            </span>
          </div>

          <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold mb-6 bg-gradient-to-r from-cyan-400 via-violet-400 to-fuchsia-400 text-transparent bg-clip-text">
            Master Every Conversation
          </h1>

          <p className="text-lg md:text-xl text-slate-400 mb-10 max-w-2xl mx-auto">
            Create custom AI personas and practice conversations with real-time
            voice interaction, emotion detection, and personalized feedback.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/studio"
              className="px-8 py-4 rounded-full bg-gradient-to-r from-cyan-500 to-violet-500 text-white font-semibold text-lg hover:from-cyan-600 hover:to-violet-600 transition-all duration-300 shadow-lg shadow-cyan-500/30 hover:scale-105 flex items-center justify-center gap-2"
            >
              Start Practicing
              <ArrowRight size={20} />
            </Link>
            <Link
              href="#features"
              className="px-8 py-4 rounded-full glass-card text-slate-300 font-semibold text-lg hover:text-white transition-all duration-300"
            >
              Learn More
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="container mx-auto px-4 py-20">
        <h2 className="text-3xl md:text-4xl font-bold text-center text-white mb-16">
          Everything You Need to Improve
        </h2>

        <div className="grid md:grid-cols-3 gap-8">
          <div className="glass-card rounded-2xl p-6 text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-xl bg-cyan-500/20 flex items-center justify-center">
              <Mic className="w-8 h-8 text-cyan-400" />
            </div>
            <h3 className="text-xl font-semibold text-white mb-3">
              Voice Interaction
            </h3>
            <p className="text-slate-400">
              Natural, real-time voice conversations with AI personas that
              respond intelligently to your speech.
            </p>
          </div>

          <div className="glass-card rounded-2xl p-6 text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-xl bg-violet-500/20 flex items-center justify-center">
              <Video className="w-8 h-8 text-violet-400" />
            </div>
            <h3 className="text-xl font-semibold text-white mb-3">
              Emotion Detection
            </h3>
            <p className="text-slate-400">
              Real-time confidence and nervousness tracking with visual feedback
              to help you stay composed.
            </p>
          </div>

          <div className="glass-card rounded-2xl p-6 text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-xl bg-fuchsia-500/20 flex items-center justify-center">
              <Brain className="w-8 h-8 text-fuchsia-400" />
            </div>
            <h3 className="text-xl font-semibold text-white mb-3">
              Smart Feedback
            </h3>
            <p className="text-slate-400">
              Get instant analysis on filler words, fluency, and communication
              patterns with actionable tips.
            </p>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="container mx-auto px-4 py-20">
        <div className="glass-card rounded-3xl p-12 text-center max-w-3xl mx-auto">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            Ready to Transform Your Communication?
          </h2>
          <p className="text-slate-400 mb-8">
            Join thousands of professionals improving their conversation skills
            with PersonaFlow AI.
          </p>
          <Link
            href="/studio"
            className="inline-flex items-center gap-2 px-8 py-4 rounded-full bg-gradient-to-r from-cyan-500 to-violet-500 text-white font-semibold text-lg hover:from-cyan-600 hover:to-violet-600 transition-all duration-300 shadow-lg shadow-cyan-500/30 hover:scale-105"
          >
            Get Started Free
            <ArrowRight size={20} />
          </Link>
        </div>
      </section>
    </main>
  );
}
