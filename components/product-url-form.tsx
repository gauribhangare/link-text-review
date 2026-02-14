"use client";

import { useState, type FormEvent } from "react";
import { Search, Loader2, ShoppingBag } from "lucide-react";

interface ProductUrlFormProps {
  onSubmit: (url: string) => void;
  isLoading: boolean;
  examples: string[];
}

export function ProductUrlForm({ onSubmit, isLoading, examples }: ProductUrlFormProps) {
  const [url, setUrl] = useState("");

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!url.trim()) return;
    onSubmit(url.trim());
  }

  return (
    <form onSubmit={handleSubmit} className="w-full">
      <div className="flex flex-col gap-2 sm:flex-row sm:gap-0">
        <div className="relative flex-1">
          <div className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 sm:left-4">
            <ShoppingBag className="h-4 w-4 text-muted-foreground sm:h-5 sm:w-5" />
          </div>
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Paste product link (Amazon, Flipkart, eBay...)"
            className="h-12 w-full rounded-xl border border-border bg-secondary pl-10 pr-4 text-sm text-foreground placeholder-muted-foreground outline-none transition-colors focus:border-primary focus:ring-1 focus:ring-primary sm:h-14 sm:rounded-r-none sm:border-r-0 sm:pl-12"
            disabled={isLoading}
            aria-label="Product URL to analyze"
          />
        </div>
        <button
          type="submit"
          disabled={isLoading || !url.trim()}
          className="flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground transition-all hover:opacity-90 active:scale-[0.98] disabled:opacity-50 sm:h-14 sm:rounded-l-none sm:rounded-r-xl sm:px-6"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Checking...</span>
            </>
          ) : (
            <>
              <Search className="h-4 w-4" />
              <span>Analyze</span>
            </>
          )}
        </button>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-1.5 sm:gap-2">
        <span className="text-[11px] text-muted-foreground sm:text-xs">Try:</span>
        {examples.map((example) => {
          const hostname = (() => {
            try {
              return new URL(example).hostname.replace("www.", "");
            } catch {
              return example;
            }
          })();
          return (
            <button
              key={example}
              type="button"
              onClick={() => {
                setUrl(example);
                onSubmit(example);
              }}
              disabled={isLoading}
              className="rounded-full border border-border bg-secondary/50 px-2.5 py-1 text-[11px] text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground active:scale-95 disabled:opacity-50 sm:px-3 sm:text-xs"
            >
              {hostname}
            </button>
          );
        })}
      </div>
    </form>
  );
}
