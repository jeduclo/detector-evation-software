"use client";

import { THRESHOLD, type DetectorResult } from "@/lib/detector";
import { useLab } from "./LabProvider";

export function Verdict({
  result,
  title,
  tooShort,
  offerPerplexity = false,
}: {
  result: DetectorResult | null;
  title: string;
  tooShort?: boolean;
  offerPerplexity?: boolean;
}) {
  const { models, loadModel } = useLab();
  if (!result) {
    return (
      <div className="card">
        <h3 className="card-title">{title}</h3>
        <p className="mt-6 text-sm text-ink-3">No result yet.</p>
      </div>
    );
  }
  const pct = Math.round(result.score * 100);
  const flagged = result.flagged;
  const maxAbs = Math.max(1.5, ...result.signals.map((s) => Math.abs(s.contribution)));
  const ppl = models.perplexity;
  return (
    <div className="card">
      <div className="flex items-baseline justify-between">
        <h3 className="card-title">{title}</h3>
        <span className="text-xs text-ink-3">{result.mode === "neural" ? "Style signals + neural" : "Style signals"}</span>
      </div>
      <div className="mt-3 flex items-center gap-3">
        <span className="font-serif text-4xl tabular-nums">{pct}%</span>
        <span
          className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${flagged ? "bg-bad-soft text-bad" : "bg-good-soft text-good"}`}
        >
          {flagged ? "▲ Flagged as AI" : "● Passes as human"}
        </span>
      </div>
      <div className="relative mt-3 h-2 rounded-full bg-line" role="img" aria-label={`AI-likeness ${pct} percent`}>
        <div className={`absolute inset-y-0 left-0 rounded-full ${flagged ? "bg-bad" : "bg-good"}`} style={{ width: `${pct}%` }} />
        <div className="absolute -top-1 h-4 w-0.5 bg-ink" style={{ left: `${THRESHOLD * 100}%` }} title="Decision threshold" />
      </div>
      <div className="mt-1 flex justify-between text-[11px] text-ink-3">
        <span>human-like</span>
        <span>threshold {Math.round(THRESHOLD * 100)}%</span>
        <span>AI-like</span>
      </div>
      {tooShort && (
        <p className="mt-3 rounded-md bg-warn-soft px-3 py-2 text-xs text-warn">
          Short text (under ~80 words or 4 sentences): these statistics are unstable. Real detectors have the same problem.
        </p>
      )}

      <div className="mt-4 flex items-center justify-between text-[11px] text-ink-3">
        <span>← pushes towards human</span>
        <span className="font-medium text-ink-2">Why: each signal&apos;s push</span>
        <span>pushes towards AI →</span>
      </div>
      <ul className="mt-1 space-y-1.5">
        {result.signals.map((s) => {
          const w = (Math.abs(s.contribution) / maxAbs) * 50;
          const ai = s.contribution > 0;
          return (
            <li key={s.key} className="group">
              <details>
                <summary className="flex cursor-pointer list-none items-center gap-2 text-xs">
                  <span className="w-44 shrink-0 truncate font-medium" title={s.label}>
                    {s.label}
                  </span>
                  <span className="relative h-2.5 flex-1 rounded bg-paper" aria-hidden>
                    <span className="absolute inset-y-0 left-1/2 w-px bg-ink-3" />
                    <span
                      className={`absolute inset-y-0 rounded ${ai ? "bg-bad/70" : "bg-good/70"}`}
                      style={ai ? { left: "50%", width: `${w}%` } : { right: "50%", width: `${w}%` }}
                    />
                  </span>
                  <span className="w-32 shrink-0 text-right text-[11px] tabular-nums text-ink-2">{s.raw}</span>
                </summary>
                <p className="mt-1 mb-2 pl-1 text-[11px] text-ink-2">
                  {s.explain}{" "}
                  <span className="text-ink-3">
                    (log-odds {s.contribution > 0 ? "+" : ""}
                    {s.contribution.toFixed(2)})
                  </span>
                </p>
              </details>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-[11px] text-ink-3">Click a signal for what it measures.</p>

      {offerPerplexity && ppl.status !== "ready" && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-md border border-line px-3 py-2 text-xs">
          <span className="flex-1 text-ink-2">
            Add <b>perplexity</b>, the signal most commercial detectors rely on (DistilGPT-2, ~85 MB, runs in this browser).
          </span>
          {ppl.status === "loading" ? (
            <span className="tabular-nums text-ink-2">Downloading {Math.round(ppl.pct * 100)}%</span>
          ) : (
            <button className="btn btn-ghost py-1" onClick={() => loadModel("perplexity")}>
              {ppl.status === "error" ? "Retry" : "Turn on"}
            </button>
          )}
          {ppl.status === "error" && <span className="w-full text-bad">{ppl.error}</span>}
        </div>
      )}
    </div>
  );
}
