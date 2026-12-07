"use client";

import { useState } from "react";
import { type JudgeResult, useLab } from "./LabProvider";

/** A second, very different detector: ask an LLM, and make it show its evidence. */
export function JudgeCard({ text, title }: { text: string; title: string }) {
  const lab = useLab();
  const [state, setState] = useState<{ for: string; busy: boolean; result?: JudgeResult; error?: string }>({ for: "", busy: false });
  const current = state.for === text ? state : { for: text, busy: false };

  if (!lab.server?.llm) return null;

  const ask = async () => {
    setState({ for: text, busy: true });
    try {
      setState({ for: text, busy: false, result: await lab.judge(text) });
    } catch (e) {
      setState({ for: text, busy: false, error: (e as Error).message });
    }
  };

  const r = current.result;
  return (
    <div className="card">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="card-title">{title}</h3>
        <span className="text-xs text-ink-3">Second opinion · uses the API</span>
      </div>
      {!r && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          {lab.server.needsCode && !lab.accessCode && (
            <input
              className="input w-40"
              placeholder="Class access code"
              value={lab.accessCode}
              onChange={(e) => lab.setAccessCode(e.target.value)}
            />
          )}
          <button className="btn btn-ghost" onClick={ask} disabled={current.busy || !text.trim()}>
            {current.busy ? "Judging…" : "Ask the LLM judge"}
          </button>
          <span className="text-xs text-ink-3">An LLM reads the text and argues for a verdict, with quotes.</span>
        </div>
      )}
      {current.error && <p className="mt-2 text-sm text-bad">{current.error}</p>}
      {r && (
        <>
          <div className="mt-3 flex items-center gap-3">
            <span className="font-serif text-3xl tabular-nums">{r.ai_probability}%</span>
            <span
              className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
                r.verdict === "likely AI" ? "bg-bad-soft text-bad" : r.verdict === "likely human" ? "bg-good-soft text-good" : "bg-warn-soft text-warn"
              }`}
            >
              {r.verdict === "likely AI" ? "▲ " : r.verdict === "likely human" ? "● " : "◆ "}
              {r.verdict}
            </span>
          </div>
          <ul className="mt-3 space-y-2">
            {r.evidence.map((e, i) => (
              <li key={i} className="text-sm">
                <span className={`mr-2 text-xs font-semibold ${e.points_to === "AI" ? "text-bad" : "text-good"}`}>
                  {e.points_to === "AI" ? "→ AI" : "→ human"}
                </span>
                <q className="font-serif">{e.quote}</q>
                <span className="text-ink-2"> · {e.why}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-ink-3">
            Could be wrong because: {r.uncertainty} · {r.model}
          </p>
        </>
      )}
    </div>
  );
}
