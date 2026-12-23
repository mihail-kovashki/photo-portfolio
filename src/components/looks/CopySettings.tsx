"use client";

import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";
import { settingsText, type LookEntry } from "@/data/catalogue";

/** Copies a recipe or preset as plain text, to dial in from notes or a chat. */
export function CopySettings({ look }: { look: LookEntry }) {
  const [result, setResult] = useState<"copied" | "failed" | null>(null);

  useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => setResult(null), 2500);
    return () => clearTimeout(timer);
  }, [result]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(settingsText(look));
      setResult("copied");
    } catch {
      setResult("failed");
    }
  };

  const Icon = result === "copied" ? Check : Copy;
  return (
    <button
      type="button"
      onClick={copy}
      className="relative tap inline-flex items-center gap-2 rounded-full border border-white/20 px-3.5 py-1.5 pointer-coarse:py-2.5 text-sm text-zinc-200 transition-colors hover:border-white/40 hover:text-white"
    >
      <Icon className="h-3.5 w-3.5" />
      <span aria-live="polite">{result === "copied" ? "Copied" : result === "failed" ? "Couldn't copy" : "Copy settings"}</span>
    </button>
  );
}
