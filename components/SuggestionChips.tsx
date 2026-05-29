"use client";

import type { Suggestion } from "@/lib/suggestions";

// Tappable prompt starters shown above the composer. Each carries the text to
// send and an optional mode (e.g. "roast").

interface Props {
  suggestions: Suggestion[];
  onPick: (s: Suggestion) => void;
  disabled?: boolean;
}

export default function SuggestionChips({ suggestions, onPick, disabled }: Props) {
  if (suggestions.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {suggestions.map((s) => (
        <button
          key={s.label}
          type="button"
          disabled={disabled}
          onClick={() => onPick(s)}
          className="group inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-1.5 text-[13px] font-medium text-ink-soft shadow-sm transition hover:border-ember/40 hover:bg-ember-tint hover:text-ember-deep disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span aria-hidden="true">{s.emoji}</span>
          {s.label}
        </button>
      ))}
    </div>
  );
}
