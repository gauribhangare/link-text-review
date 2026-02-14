"use client";

import { useEffect, useState } from "react";
import { ShieldCheck, ShieldAlert, Shield } from "lucide-react";

interface TrustScoreProps {
  score: number;
  verdict: "safe" | "suspicious" | "dangerous";
}

export function TrustScore({ score, verdict }: TrustScoreProps) {
  const [animatedScore, setAnimatedScore] = useState(0);

  useEffect(() => {
    setAnimatedScore(0);
    const duration = 1200;
    const steps = 60;
    const increment = score / steps;
    let current = 0;
    const timer = setInterval(() => {
      current += increment;
      if (current >= score) {
        setAnimatedScore(score);
        clearInterval(timer);
      } else {
        setAnimatedScore(Math.round(current));
      }
    }, duration / steps);
    return () => clearInterval(timer);
  }, [score]);

  const circumference = 2 * Math.PI * 54;
  const strokeDashoffset =
    circumference - (animatedScore / 100) * circumference;

  const colorClass =
    verdict === "safe"
      ? "text-safe"
      : verdict === "suspicious"
        ? "text-warning"
        : "text-danger";

  const strokeColor =
    verdict === "safe"
      ? "hsl(var(--safe))"
      : verdict === "suspicious"
        ? "hsl(var(--warning))"
        : "hsl(var(--danger))";

  const glowColor =
    verdict === "safe"
      ? "rgba(34, 197, 94, 0.2)"
      : verdict === "suspicious"
        ? "rgba(234, 179, 8, 0.2)"
        : "rgba(239, 68, 68, 0.2)";

  const VerdictIcon =
    verdict === "safe"
      ? ShieldCheck
      : verdict === "suspicious"
        ? Shield
        : ShieldAlert;

  const verdictLabel =
    verdict === "safe"
      ? "Safe"
      : verdict === "suspicious"
        ? "Suspicious"
        : "Dangerous";

  return (
    <div className="flex flex-col items-center gap-4 sm:gap-5">
      <div
        className="relative h-36 w-36 sm:h-44 sm:w-44"
        style={{ filter: `drop-shadow(0 0 20px ${glowColor})` }}
      >
        <svg className="h-full w-full -rotate-90" viewBox="0 0 120 120">
          <circle
            cx="60"
            cy="60"
            r="54"
            fill="none"
            stroke="hsl(var(--border))"
            strokeWidth="6"
          />
          <circle
            cx="60"
            cy="60"
            r="54"
            fill="none"
            stroke={strokeColor}
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            className="transition-all duration-1000 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-3xl font-bold tabular-nums sm:text-4xl ${colorClass}`}>
            {animatedScore}
          </span>
          <span className="text-[10px] text-muted-foreground sm:text-xs">out of 100</span>
        </div>
      </div>
      <div
        className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold sm:px-4 sm:py-2 sm:text-sm ${
          verdict === "safe"
            ? "bg-safe/15 text-safe"
            : verdict === "suspicious"
              ? "bg-warning/15 text-warning"
              : "bg-danger/15 text-danger"
        }`}
      >
        <VerdictIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
        {verdictLabel}
      </div>
    </div>
  );
}
