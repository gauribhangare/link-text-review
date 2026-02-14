"use client";

import React from "react";
import { useState } from "react";
import { Search, Loader2 } from "lucide-react";

interface TextFormProps {
  onSubmit: (text: string) => void;
  isLoading: boolean;
  placeholder: string;
  examples?: { label: string; text: string }[];
}

export function TextForm({
  onSubmit,
  isLoading,
  placeholder,
  examples,
}: TextFormProps) {
  const [text, setText] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (text.trim()) {
      onSubmit(text.trim());
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder}
        rows={4}
        className="w-full resize-none rounded-xl border border-border bg-secondary px-3.5 py-3 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary sm:px-4 sm:rows-5"
        disabled={isLoading}
        aria-label="Message to analyze"
      />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <span className="text-[11px] text-muted-foreground sm:text-xs">Try:</span>
          {examples?.map((example) => (
            <button
              key={example.label}
              type="button"
              onClick={() => {
                setText(example.text);
                onSubmit(example.text);
              }}
              className="rounded-full border border-border bg-secondary/50 px-2.5 py-1 text-[11px] text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground active:scale-95 disabled:opacity-50 sm:px-3 sm:text-xs"
              disabled={isLoading}
            >
              {example.label}
            </button>
          ))}
        </div>
        <button
          type="submit"
          disabled={!text.trim() || isLoading}
          className="flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground transition-all hover:opacity-90 active:scale-[0.98] disabled:opacity-50 sm:h-11 sm:px-6"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Analyzing...</span>
            </>
          ) : (
            <>
              <Search className="h-4 w-4" />
              <span>Analyze</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
