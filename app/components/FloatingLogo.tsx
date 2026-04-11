"use client";

import { Mic } from "lucide-react";

export default function FloatingLogo() {
  return (
    <div className="relative">
      {/* Orbiting rings */}
      <div className="absolute inset-0 -m-8">
        <div className="absolute inset-0 rounded-full border border-blue-500/20 animate-pulse-slow" />
        <div
          className="absolute inset-0 rounded-full border border-purple-500/20"
          style={{ animation: "orbit 15s linear infinite" }}
        />
        <div
          className="absolute inset-0 rounded-full border border-pink-500/20"
          style={{ animation: "orbit 20s linear infinite reverse" }}
        />
      </div>

      {/* Main logo */}
      <div className="relative w-24 h-24">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-purple-600 rounded-2xl blur-xl opacity-50 animate-pulse-slow" />
        <div className="relative w-full h-full bg-gradient-to-br from-blue-600 to-purple-700 rounded-2xl shadow-3d flex items-center justify-center transform transition-transform hover:scale-110 duration-300">
          <Mic className="w-12 h-12 text-white" />
        </div>
      </div>
    </div>
  );
}
