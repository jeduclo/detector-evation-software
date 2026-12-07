"use client";

import { useRef, useState } from "react";
import { ACCEPT, extractText } from "@/lib/extract";

/** Wraps a text area: adds an upload button and lets users drop a file on it. */
export function UploadDropZone({
  onText,
  children,
}: {
  onText: (text: string, fileName: string) => void;
  children: React.ReactNode;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const [status, setStatus] = useState<{ kind: "busy" | "ok" | "err"; msg: string } | null>(null);

  const handle = async (file: File | undefined) => {
    if (!file) return;
    setStatus({ kind: "busy", msg: `Reading ${file.name}…` });
    try {
      const text = await extractText(file);
      if (!text.trim()) throw new Error("No text found. Scanned PDFs (images of text) can't be read.");
      onText(text, file.name);
      const words = text.split(/\s+/).filter(Boolean).length;
      setStatus({ kind: "ok", msg: `Loaded ${file.name} · ${words.toLocaleString()} words` });
    } catch (e) {
      setStatus({ kind: "err", msg: (e as Error).message });
    }
  };

  return (
    <div
      className="relative"
      onDragOver={(e) => {
        e.preventDefault();
        setDrag(true);
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDrag(false);
        void handle(e.dataTransfer.files[0]);
      }}
    >
      {children}
      {drag && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-lg border-2 border-dashed border-accent bg-accent-soft/90 text-sm font-medium text-accent">
          Drop a .txt, .docx or .pdf file
        </div>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <button type="button" className="btn btn-ghost py-1.5" onClick={() => input.current?.click()}>
          ⇪ Upload a page (.txt, .docx, .pdf)
        </button>
        <span className="text-xs text-ink-3">or drag a file onto the text box · read in your browser, never uploaded</span>
        <input
          ref={input}
          type="file"
          accept={ACCEPT}
          className="hidden"
          onChange={(e) => {
            void handle(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>
      {status && (
        <p className={`mt-1 text-xs ${status.kind === "err" ? "text-bad" : status.kind === "ok" ? "text-good" : "text-ink-2"}`}>
          {status.msg}
        </p>
      )}
    </div>
  );
}

export const SOFT_WORD_LIMIT = 2000;

export function LengthNote({ words }: { words: number }) {
  if (words <= SOFT_WORD_LIMIT) return null;
  return (
    <p className="mt-1 rounded-md bg-warn-soft px-3 py-1.5 text-xs text-warn">
      {words.toLocaleString()} words. The lab is tuned for up to about {SOFT_WORD_LIMIT.toLocaleString()} words (a page or
      two). Longer texts work but neural metrics only read the first ~1,100 words and the LLM rewrite is capped.
    </p>
  );
}
