import { FlameMark } from "./Logo";

// Shown while Claude is composing a reply — three flickering dots in an
// assistant-style bubble.

export default function TypingIndicator() {
  return (
    <div className="flex items-end gap-2.5 animate-rise">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-ink">
        <FlameMark className="h-4 w-4" />
      </span>
      <div className="flex items-center gap-1.5 rounded-bubble rounded-bl-md border border-line bg-surface px-4 py-3.5 shadow-sm">
        <span className="typing-dot h-2 w-2 rounded-full bg-ink-faint" />
        <span className="typing-dot h-2 w-2 rounded-full bg-ink-faint" />
        <span className="typing-dot h-2 w-2 rounded-full bg-ink-faint" />
      </div>
    </div>
  );
}
