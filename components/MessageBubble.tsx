import type { ChatMessage, StatementSummary } from "@/lib/types";
import { FlameMark } from "./Logo";
import SpendingChart from "./SpendingChart";

// One chat message. User messages sit right (ink bubble); assistant messages
// sit left (surface card) with the flame avatar. Assistant messages can carry
// an inline category chart and can render an error state.

interface Props {
  message: ChatMessage;
  summary: StatementSummary;
}

export default function MessageBubble({ message, summary }: Props) {
  const isUser = message.role === "user";

  if (isUser) {
    return (
      <div className="flex justify-end animate-rise">
        <div className="max-w-[82%] rounded-bubble rounded-br-md bg-ink px-4 py-2.5 text-[15px] leading-relaxed text-paper shadow-sm">
          {renderText(message.content)}
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-end gap-2.5 animate-rise">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-ink">
        <FlameMark className="h-4 w-4" />
      </span>
      <div className="max-w-[82%] space-y-3">
        <div
          className={`rounded-bubble rounded-bl-md border px-4 py-2.5 text-[15px] leading-relaxed shadow-sm ${
            message.isError
              ? "border-ember/30 bg-ember-tint text-ember-deep"
              : "border-line bg-surface text-ink"
          }`}
        >
          {renderText(message.content)}
        </div>

        {message.showChart && !message.isError && (
          <div className="rounded-2xl border border-line bg-surface p-4 shadow-sm animate-pop">
            <SpendingChart data={summary.byCategory} total={summary.totalSpend} />
          </div>
        )}
      </div>
    </div>
  );
}

/** Render plain text, preserving paragraph breaks from the model. */
function renderText(text: string) {
  const paragraphs = text.split(/\n{2,}/);
  return paragraphs.map((p, i) => (
    <p key={i} className={i > 0 ? "mt-2" : undefined}>
      {p.split("\n").map((line, j) => (
        <span key={j}>
          {j > 0 && <br />}
          {line}
        </span>
      ))}
    </p>
  ));
}
