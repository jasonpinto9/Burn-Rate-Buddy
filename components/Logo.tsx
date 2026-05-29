// Flame wordmark for Burn Rate Buddy. The flame gently flickers (CSS).

export function FlameMark({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        className="flame-flicker"
        d="M13.5 2c.3 3-1.2 4.4-2.7 5.8C9.1 9.4 7.5 11 7.5 14a4.5 4.5 0 0 0 9 0c0-1.6-.6-2.8-1.3-3.8.2 1-.3 2-1.2 2.4.5-2-1-3.6-1-5.6 0-2 .8-3.8 1.5-5Z"
        fill="url(#flameGrad)"
      />
      <defs>
        <linearGradient id="flameGrad" x1="12" y1="2" x2="12" y2="18.5" gradientUnits="userSpaceOnUse">
          <stop stopColor="#e0a13a" />
          <stop offset="0.55" stopColor="#ef5a23" />
          <stop offset="1" stopColor="#d8430f" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function Wordmark() {
  return (
    <div className="flex items-center gap-2.5">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-ink shadow-sm">
        <FlameMark className="h-5 w-5" />
      </span>
      <div className="leading-none">
        <span className="block font-display text-lg font-bold tracking-tight text-ink">
          Burn Rate Buddy
        </span>
        <span className="block text-[11px] font-medium text-ink-faint">
          your money, in plain words
        </span>
      </div>
    </div>
  );
}
