// Starter prompts shown as tappable chips, plus a tiny heuristic for deciding
// when an assistant answer should carry an inline category chart.

export interface Suggestion {
  /** Short label on the chip. */
  label: string;
  emoji: string;
  /** The actual message text sent to Claude. */
  prompt: string;
  /** Optional tone nudge forwarded to the API. */
  mode?: "roast";
}

export const STARTER_SUGGESTIONS: Suggestion[] = [
  {
    label: "Where does my money go?",
    emoji: "🧭",
    prompt: "Where does most of my money go? Give me the top categories.",
  },
  {
    label: "Overspending on food?",
    emoji: "🍔",
    prompt: "Did I overspend on food this month? Be honest.",
  },
  {
    label: "Can I afford ₹15,000?",
    emoji: "📱",
    prompt:
      "Can I afford a ₹15,000 phone right now without wrecking my month?",
  },
  {
    label: "Wasted subscriptions?",
    emoji: "🔁",
    prompt: "Which subscriptions am I wasting money on? Anything I should cut?",
  },
  {
    label: "This month vs last",
    emoji: "📊",
    prompt: "How does my spending this month compare to last month?",
  },
  {
    label: "Roast my spending",
    emoji: "🔥",
    prompt: "Roast my spending. Don't hold back.",
    mode: "roast",
  },
];

const CHART_KEYWORDS = [
  "where",
  "category",
  "categories",
  "breakdown",
  "break down",
  "most of my money",
  "go to",
  "goes",
  "spending on",
  "spend on",
  "split",
  "biggest",
  "top ",
  "overspend",
  "compare",
];

/** Heuristic: does this question warrant showing the category breakdown? */
export function wantsChart(text: string): boolean {
  const t = text.toLowerCase();
  return CHART_KEYWORDS.some((kw) => t.includes(kw));
}
