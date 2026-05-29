import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import type { ChatMessage, StatementSummary } from "@/lib/types";
import { buildSummaryContext, SYSTEM_PROMPT } from "@/lib/prompt";

// Serverless proxy for Claude. The ANTHROPIC_API_KEY lives ONLY here, on the
// server — it is never shipped to the browser. The browser sends the user's
// question plus the anonymized statement summary; this route forwards it to
// Claude and returns the reply.

export const runtime = "nodejs";
export const maxDuration = 30;

const MODEL = "claude-sonnet-4-6";

interface ChatRequest {
  messages: ChatMessage[];
  summary: StatementSummary;
  /** Optional tone nudge, e.g. "roast" for the candid roast mode. */
  mode?: "roast" | "normal";
}

export async function POST(req: Request) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey || apiKey === "your-anthropic-api-key-here") {
    return NextResponse.json(
      { error: "The server is missing its ANTHROPIC_API_KEY. Add it to .env.local (see README)." },
      { status: 500 }
    );
  }

  let body: ChatRequest;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const { messages, summary, mode } = body;
  if (!Array.isArray(messages) || messages.length === 0) {
    return NextResponse.json({ error: "No message to answer." }, { status: 400 });
  }
  if (!summary || typeof summary !== "object") {
    return NextResponse.json(
      { error: "No statement data — upload a statement first." },
      { status: 400 }
    );
  }

  const client = new Anthropic({ apiKey });

  // System is split into two blocks: the frozen instructions, then the
  // per-session statement summary. The cache_control marker on the summary
  // lets repeated questions in one conversation reuse this prefix.
  const system: Anthropic.TextBlockParam[] = [
    { type: "text", text: SYSTEM_PROMPT },
    {
      type: "text",
      text: buildSummaryContext(summary, mode === "roast"),
      cache_control: { type: "ephemeral" },
    },
  ];

  // Only roles + text content cross the wire to Claude.
  const apiMessages: Anthropic.MessageParam[] = messages.map((m) => ({
    role: m.role,
    content: m.content,
  }));

  try {
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 1024,
      thinking: { type: "disabled" },
      output_config: { effort: "low" },
      system,
      messages: apiMessages,
    });

    const reply = response.content
      .filter((b): b is Anthropic.TextBlock => b.type === "text")
      .map((b) => b.text)
      .join("")
      .trim();

    if (!reply) {
      return NextResponse.json(
        { error: "Claude didn't return a reply. Try rephrasing your question." },
        { status: 502 }
      );
    }

    return NextResponse.json({ reply });
  } catch (err) {
    // Map common Anthropic errors to friendly messages + correct status codes.
    if (err instanceof Anthropic.AuthenticationError) {
      return NextResponse.json(
        { error: "The server's API key was rejected. Check ANTHROPIC_API_KEY." },
        { status: 502 }
      );
    }
    if (err instanceof Anthropic.RateLimitError) {
      return NextResponse.json(
        { error: "Hit a rate limit talking to Claude. Give it a few seconds and retry." },
        { status: 429 }
      );
    }
    if (err instanceof Anthropic.APIError) {
      return NextResponse.json(
        { error: `Claude API error (${err.status ?? "?"}). Please try again.` },
        { status: 502 }
      );
    }
    return NextResponse.json(
      { error: "Something went wrong reaching Claude. Please try again." },
      { status: 500 }
    );
  }
}
