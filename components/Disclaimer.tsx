// Two trust signals the spec requires, kept visible but unobtrusive:
//  1. "informational only, not financial advice"
//  2. privacy: data stays in the browser; only anonymized summaries go to Claude.

export function PrivacyNote() {
  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-line bg-surface/70 px-3.5 py-2.5 text-[12.5px] leading-snug text-ink-soft">
      <ShieldIcon className="mt-0.5 h-4 w-4 shrink-0 text-mint" />
      <p>
        <span className="font-semibold text-ink">Private by design.</span> Your
        statement is parsed in your browser and never uploaded. Only an
        anonymized summary (totals and categories — no account numbers) is sent
        to Claude to answer your questions.
      </p>
    </div>
  );
}

export function AdviceDisclaimer({ className = "" }: { className?: string }) {
  return (
    <p className={`text-[11px] leading-snug text-ink-faint ${className}`}>
      Burn Rate Buddy is for information and reflection only — it is{" "}
      <span className="font-semibold text-ink-soft">not financial advice</span>.
      Double-check anything important before acting on it.
    </p>
  );
}

function ShieldIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path
        d="M10 2.5 4 4.6v4.2c0 3.6 2.5 6.4 6 7.7 3.5-1.3 6-4.1 6-7.7V4.6L10 2.5Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="m7.5 10 1.7 1.7 3.3-3.4"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
