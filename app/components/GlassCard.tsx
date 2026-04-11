"use client";

import { ReactNode } from "react";

interface GlassCardProps {
  children: ReactNode;
  className?: string;
  glow?: "blue" | "purple" | "none";
  hover?: boolean;
}

export default function GlassCard({
  children,
  className = "",
  glow = "none",
  hover = true,
}: GlassCardProps) {
  const glowClasses = {
    blue: "hover:shadow-glow-blue",
    purple: "hover:shadow-glow-purple",
    none: "",
  };

  return (
    <div
      className={`
        relative bg-gray-800/40 backdrop-blur-xl 
        border border-white/10 rounded-2xl
        shadow-3d transition-all duration-500
        ${hover ? "hover:shadow-3d-hover hover:scale-[1.02] hover:border-white/20" : ""}
        ${glowClasses[glow]}
        ${className}
      `}
      style={{
        transformStyle: "preserve-3d",
      }}
    >
      {/* Inner highlight */}
      <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-white/5 to-transparent pointer-events-none" />

      {/* Top edge highlight */}
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />

      {children}
    </div>
  );
}
