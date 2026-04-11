"use client";

import { ReactNode, ButtonHTMLAttributes } from "react";

interface GlowButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: "primary" | "secondary" | "danger" | "icon";
  size?: "sm" | "md" | "lg";
  glowing?: boolean;
}

export default function GlowButton({
  children,
  variant = "primary",
  size = "md",
  glowing = false,
  className = "",
  ...props
}: GlowButtonProps) {
  const variants = {
    primary:
      "bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white",
    secondary:
      "bg-gray-700/80 hover:bg-gray-600/80 text-white border border-white/10",
    danger:
      "bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white",
    icon: "bg-gray-700/60 hover:bg-gray-600/60 text-white border border-white/10",
  };

  const sizes = {
    sm: "p-2 text-sm",
    md: "px-4 py-2.5",
    lg: "px-6 py-3 text-lg",
  };

  return (
    <button
      className={`
        relative overflow-hidden rounded-full font-semibold
        transition-all duration-300 transform
        shadow-3d hover:shadow-3d-hover hover:scale-105
        active:scale-95 backdrop-blur-sm
        ${variants[variant]}
        ${sizes[size]}
        ${glowing ? "animate-glow" : ""}
        ${className}
      `}
      {...props}
    >
      {/* Shimmer effect */}
      <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/20 to-transparent" />

      {/* Inner shadow for 3D effect */}
      <div className="absolute inset-0 rounded-full shadow-inner-3d pointer-events-none" />

      <span className="relative z-10 flex items-center justify-center gap-2">
        {children}
      </span>
    </button>
  );
}
