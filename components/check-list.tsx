"use client";

import { CheckCircle2, XCircle } from "lucide-react";

interface Check {
  name: string;
  passed: boolean;
  description: string;
}

export function CheckList({ checks }: { checks: Check[] }) {
  return (
    <div className="custom-scrollbar stagger-children max-h-[380px] overflow-y-auto pr-1 sm:max-h-[420px]">
      {checks.map((check) => (
        <div
          key={check.name}
          className="mb-2 flex items-start gap-2.5 rounded-lg border border-border bg-secondary/40 p-2.5 transition-colors hover:bg-secondary/70 sm:gap-3 sm:p-3"
        >
          {check.passed ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-safe" />
          ) : (
            <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
          )}
          <div className="min-w-0">
            <p className="text-xs font-medium leading-tight text-foreground sm:text-sm">
              {check.name}
            </p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground sm:text-xs">
              {check.description}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
