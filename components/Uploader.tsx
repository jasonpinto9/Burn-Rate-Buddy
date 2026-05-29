"use client";

import { useRef, useState } from "react";
import { FlameMark } from "./Logo";
import { PrivacyNote } from "./Disclaimer";

// Landing state: drag-and-drop or pick a CSV/PDF, or load the bundled sample.
// Parsing happens in the parent; this component only surfaces files + errors.

interface Props {
  onPick: (file: File) => void;
  loading: boolean;
  error: string | null;
}

export default function Uploader({ onPick, loading, error }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  function handleFiles(files: FileList | null) {
    const file = files?.[0];
    if (file) onPick(file);
  }

  async function loadSample() {
    if (loading) return;
    const res = await fetch("/sample-statement.csv");
    const blob = await res.blob();
    onPick(new File([blob], "sample-statement.csv", { type: "text/csv" }));
  }

  return (
    <div className="mx-auto w-full max-w-xl">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={`relative overflow-hidden rounded-3xl border-2 border-dashed bg-surface px-6 py-12 text-center shadow-sm transition ${
          dragging ? "border-ember bg-ember-tint" : "border-line"
        }`}
      >
        <span className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-2xl bg-ink shadow-md">
          <FlameMark className="h-9 w-9" />
        </span>

        <h2 className="font-display text-2xl font-bold tracking-tight text-ink">
          Drop your statement in
        </h2>
        <p className="mx-auto mt-2 max-w-sm text-[15px] leading-relaxed text-ink-soft">
          A bank or UPI export as <span className="font-medium text-ink">CSV</span>{" "}
          (best) or <span className="font-medium text-ink">PDF</span>. We&apos;ll
          read it right here in your browser and you can start asking questions.
        </p>

        <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <button
            onClick={() => inputRef.current?.click()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl bg-ember px-5 py-2.5 text-sm font-semibold text-paper shadow-sm transition hover:bg-ember-deep disabled:opacity-50"
          >
            {loading ? "Reading…" : "Choose a file"}
          </button>
          <button
            onClick={loadSample}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-5 py-2.5 text-sm font-semibold text-ink-soft transition hover:border-ember/40 hover:text-ember-deep disabled:opacity-50"
          >
            ✨ Try a sample statement
          </button>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept=".csv,.pdf,text/csv,application/pdf"
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />

        {error && (
          <p className="mx-auto mt-5 max-w-md rounded-xl border border-ember/30 bg-ember-tint px-4 py-2.5 text-sm text-ember-deep animate-rise">
            {error}
          </p>
        )}
      </div>

      <div className="mt-4">
        <PrivacyNote />
      </div>
    </div>
  );
}
