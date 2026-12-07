"use client";

import { MODELS, type ModelKey } from "@/lib/neural";
import { useLab } from "./LabProvider";

const WHY: Record<ModelKey, string> = {
  perplexity: "Adds real perplexity to the detector, as in the original Python lab (GPT-2 family).",
  embedding: "Replaces word-overlap with true semantic similarity (sentence embeddings).",
  classifier: "Adds a pretrained detector score. Large download; trained on 2019-era GPT-2 text.",
};

export function ModelPanel({ compact = false }: { compact?: boolean }) {
  const { models, loadModel } = useLab();
  return (
    <div className="card">
      <div className="flex items-baseline justify-between gap-4">
        <h3 className="card-title">Neural models (optional)</h3>
        <span className="text-xs text-ink-3">Run in this browser · cached after first download</span>
      </div>
      {!compact && (
        <p className="mt-2 text-sm text-ink-2">
          Without these, the lab uses fast JavaScript measures (burstiness, lexical tells, word overlap). Switch them on to
          reproduce the full Python pipeline on the student&apos;s own machine.
        </p>
      )}
      <ul className="mt-3 space-y-2">
        {(Object.keys(MODELS) as ModelKey[]).map((k) => {
          const s = models[k];
          return (
            <li key={k} className="flex flex-wrap items-center gap-3 rounded-lg border border-line px-3 py-2">
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium">
                  {MODELS[k].label} <span className="font-normal text-ink-3">· ~{MODELS[k].approxMB} MB</span>
                </div>
                {!compact && <div className="text-xs text-ink-2">{WHY[k]}</div>}
                {s.status === "error" && <div className="text-xs text-bad">Could not load: {s.error}</div>}
              </div>
              {s.status === "ready" && <span className="text-xs font-medium text-good">✓ Ready</span>}
              {s.status === "loading" && (
                <div className="flex w-40 items-center gap-2" aria-label="Downloading">
                  <div className="h-1.5 flex-1 overflow-hidden rounded bg-line">
                    <div className="h-full bg-accent transition-all" style={{ width: `${Math.round(s.pct * 100)}%` }} />
                  </div>
                  <span className="w-9 text-right text-xs tabular-nums text-ink-2">{Math.round(s.pct * 100)}%</span>
                </div>
              )}
              {(s.status === "off" || s.status === "error") && (
                <button className="btn btn-ghost py-1" onClick={() => loadModel(k)}>
                  {s.status === "error" ? "Retry" : "Load"}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
