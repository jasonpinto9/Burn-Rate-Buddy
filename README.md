# 🔥 Burn Rate Buddy

**Chat about your money like you're texting a smart friend — not staring at a dashboard.**

Upload a bank or UPI statement, and Burn Rate Buddy parses it _in your browser_, then lets you ask plain-English questions that are answered by Claude, grounded in your **real numbers**:

- _"Did I overspend on food this month?"_
- _"Can I afford a ₹15,000 phone right now?"_
- _"Where does most of my money go?"_
- _"Which subscriptions am I wasting money on?"_
- _"Roast my spending."_ 🔥

No dashboards to learn, no generic advice — just specific, candid answers in rupees.

---

## 📸 Screenshot

> _Placeholder — drop a screenshot or GIF here._
>
> ![Burn Rate Buddy screenshot](./docs/screenshot.png)

---

## ✨ What it does

- **Upload CSV or PDF** — bank/UPI exports are parsed entirely client-side.
- **Auto-categorizes** transactions (Food, Transport, Shopping, Bills, Subscriptions, Entertainment, Other) with keyword matching tuned for Indian merchants (Swiggy, Zepto, Ola, BookMyShow, Amazon.in, Netflix…).
- **Conversational answers** from Claude — concise, warm, and always tied to your actual amounts and categories.
- **Inline spending charts** (donut / bar) appear when you ask where your money goes.
- **Subscription detector** flags recurring charges automatically.
- **Affordability checks** that reason from your real monthly surplus.
- **Month-over-month** comparison when your statement spans multiple months.
- **Roast mode** — a funny, brutally honest summary of your habits.
- **Indian formatting** throughout (₹, lakh/crore digit grouping).

## 🔒 Privacy

Your statement **never leaves your browser**. Parsing and categorization happen client-side. Only an **anonymized summary** — totals, per-category sums, detected subscriptions, and a few top expenses (no account numbers, no balances, no full transaction log) — is sent to Claude to answer your questions. There's no database, no auth, and nothing is stored: refresh the page and it's gone.

> ⚠️ Burn Rate Buddy is for information and reflection only. It is **not financial advice**.

---

## 🧰 Tech stack

| Layer     | Choice                                                              |
| --------- | ------------------------------------------------------------------- |
| Framework | **Next.js 16** (App Router) — single stack, one-click Vercel deploy |
| Language  | TypeScript                                                          |
| Styling   | **Tailwind CSS v4** (CSS-based theme)                               |
| AI        | **Claude** via `@anthropic-ai/sdk`, model `claude-sonnet-4-6`       |
| API       | Next.js Route Handler at `/api/chat` (keeps the API key server-side)|
| Parsing   | `papaparse` (CSV) + `pdfjs-dist` (PDF), both in the browser         |
| Charts    | `recharts`                                                          |
| Storage   | None — everything lives in browser memory                           |

> **A note on PDFs:** the original spec named `pdf-parse`, but that library is Node-only and can't run in the browser, which would break the privacy guarantee. We use `pdfjs-dist` (Mozilla's pdf.js) instead. PDF parsing is best-effort (bank layouts vary wildly) — **CSV is the reliable path**, and there's a graceful fallback if a PDF can't be read.

---

## 🚀 Local setup

**Prerequisites:** Node 18.18+ (Node 20+ recommended) and an [Anthropic API key](https://console.anthropic.com/).

```bash
# 1. Install dependencies
npm install

# 2. Configure your API key
cp .env.example .env.local
#   then edit .env.local and set:
#   ANTHROPIC_API_KEY=sk-ant-...

# 3. Run the dev server
npm run dev
```

Open <http://localhost:3000>, click **"Try a sample statement"** (or drop your own CSV), and start chatting.

> Without a valid key, parsing and charts still work — the chat returns a friendly "missing API key" message instead of crashing.

---

## ▲ Deploy to Vercel

This is a single Next.js app — deployment is one click plus one env var.

1. Push the repo to GitHub.
2. In [Vercel](https://vercel.com/new), **import** the repo (framework auto-detects as Next.js).
3. Under **Settings → Environment Variables**, add:
   - `ANTHROPIC_API_KEY` = your key (Production + Preview).
4. **Deploy.**

The `ANTHROPIC_API_KEY` is read only inside the `/api/chat` route handler (server-side) — it's never exposed to the browser.

---

## 🗂️ Project structure

```
app/
├── api/chat/route.ts     # serverless Claude proxy — API key stays here
├── layout.tsx · page.tsx · globals.css
components/                # Uploader, ChatWindow, MessageBubble, SpendingChart, …
lib/
├── parse.ts · pdf.ts      # browser-side CSV + PDF → transactions
├── categorize.ts          # keyword categorization
├── summarize.ts           # builds the anonymized summary sent to Claude
├── subscriptions.ts       # recurring-charge detection
├── prompt.ts              # system prompt + summary serializer
├── format.ts              # ₹ / Indian number formatting
└── types.ts
public/sample-statement.csv
```

---

## 💡 Why I built this

Most personal-finance apps bury you in dashboards, charts, and budgets you never revisit. But the questions people actually have are conversational — _"can I afford this?"_, _"am I wasting money on subscriptions?"_, _"why am I always broke by the 20th?"_

Burn Rate Buddy is an experiment in answering those questions the way a financially-savvy friend would: directly, with your real numbers, in a chat. It's also a showcase of grounding an LLM in private user data **without** sending that data anywhere — parsing stays in the browser, and only a minimal anonymized summary reaches the model.
