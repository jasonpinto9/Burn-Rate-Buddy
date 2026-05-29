"use client";

import { useState } from "react";
import type { ChatMessage, StatementSummary, Transaction } from "@/lib/types";
import { parseStatement, EmptyStatementError } from "@/lib/parse";
import { summarize } from "@/lib/summarize";
import { wantsChart, STARTER_SUGGESTIONS } from "@/lib/suggestions";
import { formatINR } from "@/lib/format";
import { Wordmark } from "./Logo";
import Uploader from "./Uploader";
import InsightsPanel from "./InsightsPanel";
import ChatWindow from "./ChatWindow";

// Top-level client orchestrator. Owns all state (browser-only): the parsed
// summary and the chat transcript. No persistence — refresh clears everything.

const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.round(Math.random() * 1e6)}`;

export default function BurnRateApp() {
  const [summary, setSummary] = useState<StatementSummary | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [thinking, setThinking] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  async function handlePick(file: File) {
    setUploading(true);
    setUploadError(null);
    try {
      const txns: Transaction[] = await parseStatement(file);
      const next = summarize(txns);
      setSummary(next);
      setMessages([{ id: newId(), role: "assistant", content: greeting(next) }]);
    } catch (err) {
      const msg =
        err instanceof EmptyStatementError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Couldn't read that file. Try a CSV export.";
      setUploadError(msg);
    } finally {
      setUploading(false);
    }
  }

  async function sendMessage(text: string, mode?: "roast") {
    if (!summary || thinking) return;

    const userMsg: ChatMessage = { id: newId(), role: "user", content: text };
    const history = [...messages, userMsg];
    setMessages(history);
    setThinking(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: history.map((m) => ({
            id: m.id,
            role: m.role,
            content: m.content,
          })),
          summary,
          mode: mode ?? "normal",
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "Something went wrong.");

      setMessages((prev) => [
        ...prev,
        {
          id: newId(),
          role: "assistant",
          content: data.reply as string,
          showChart: wantsChart(text),
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: newId(),
          role: "assistant",
          isError: true,
          content:
            err instanceof Error
              ? err.message
              : "I couldn't reach Claude just now. Please try again.",
        },
      ]);
    } finally {
      setThinking(false);
    }
  }

  function reset() {
    setSummary(null);
    setMessages([]);
    setUploadError(null);
  }

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex shrink-0 items-center justify-between border-b border-line bg-surface/70 px-4 py-3 backdrop-blur sm:px-6">
        <Wordmark />
        {summary && (
          <button
            onClick={reset}
            className="rounded-lg border border-line bg-surface px-3 py-1.5 text-sm font-medium text-ink-soft transition hover:border-ember/40 hover:text-ember-deep"
          >
            New statement
          </button>
        )}
      </header>

      <main className="flex min-h-0 flex-1 flex-col px-4 py-4 sm:px-6 sm:py-6">
        {!summary ? (
          <div className="flex flex-1 items-center justify-center">
            <Uploader onPick={handlePick} loading={uploading} error={uploadError} />
          </div>
        ) : (
          <div className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col gap-5 lg:flex-row">
            <InsightsPanel summary={summary} />
            <ChatWindow
              messages={messages}
              summary={summary}
              thinking={thinking}
              suggestions={STARTER_SUGGESTIONS}
              onSend={sendMessage}
            />
          </div>
        )}
      </main>
    </div>
  );
}

/** A friendly, instant (no-API) opening message summarizing the statement. */
function greeting(s: StatementSummary): string {
  const top = s.byCategory[0];
  const range =
    s.months.length > 1
      ? `${s.months.length} months`
      : "this statement";
  const topLine = top
    ? ` Your biggest bucket is ${top.category} at ${formatINR(top.total)}.`
    : "";
  return `Got it — I read ${s.transactionCount} transactions across ${range}. You spent ${formatINR(
    s.totalSpend
  )} and took in ${formatINR(s.totalIncome)}, leaving ${formatINR(
    s.surplus
  )}.${topLine}\n\nAsk me anything, or tap a suggestion below. 👇`;
}
