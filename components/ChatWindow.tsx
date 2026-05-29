"use client";

import { useEffect, useRef, useState } from "react";
import type { ChatMessage, StatementSummary } from "@/lib/types";
import type { Suggestion } from "@/lib/suggestions";
import MessageBubble from "./MessageBubble";
import TypingIndicator from "./TypingIndicator";
import SuggestionChips from "./SuggestionChips";
import { AdviceDisclaimer } from "./Disclaimer";

interface Props {
  messages: ChatMessage[];
  summary: StatementSummary;
  thinking: boolean;
  suggestions: Suggestion[];
  onSend: (text: string, mode?: "roast") => void;
}

export default function ChatWindow({
  messages,
  summary,
  thinking,
  suggestions,
  onSend,
}: Props) {
  const [draft, setDraft] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  // Smooth-scroll to the newest message / typing indicator.
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, thinking]);

  function submit() {
    const text = draft.trim();
    if (!text || thinking) return;
    setDraft("");
    onSend(text);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-line bg-paper/60 shadow-sm">
      {/* Messages */}
      <div ref={scrollRef} className="scroll-soft flex-1 space-y-5 overflow-y-auto p-4 sm:p-5">
        {messages.map((m) => (
          <MessageBubble key={m.id} message={m} summary={summary} />
        ))}
        {thinking && <TypingIndicator />}
        <div ref={endRef} />
      </div>

      {/* Composer */}
      <div className="border-t border-line bg-surface/80 p-3 sm:p-4 backdrop-blur">
        {suggestions.length > 0 && (
          <div className="mb-3">
            <SuggestionChips
              suggestions={suggestions}
              disabled={thinking}
              onPick={(s) => onSend(s.prompt, s.mode)}
            />
          </div>
        )}

        <div className="flex items-end gap-2 rounded-2xl border border-line bg-surface px-3 py-2 shadow-sm focus-within:border-ember/40">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKeyDown}
            rows={1}
            placeholder="Ask about your money…"
            className="max-h-32 flex-1 resize-none bg-transparent py-1.5 text-[15px] text-ink outline-none placeholder:text-ink-faint"
          />
          <button
            onClick={submit}
            disabled={thinking || !draft.trim()}
            aria-label="Send"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-ember text-paper transition hover:bg-ember-deep disabled:cursor-not-allowed disabled:opacity-40"
          >
            <SendIcon className="h-4 w-4" />
          </button>
        </div>

        <AdviceDisclaimer className="mt-2 px-1" />
      </div>
    </div>
  );
}

function SendIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path
        d="M3 10 17 3l-4 14-3.5-5.5L3 10Z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}
