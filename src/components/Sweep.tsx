"use client";

import { useState } from "react";
import { THRESHOLD } from "@/lib/detector";
import { retainedShare } from "@/lib/diff";
import { perturb } from "@/lib/perturb";
import { SAMPLES } from "@/lib/samples";
import { ruleBasedScrub } from "@/lib/scrub";
import { clamp } from "@/lib/text";
import { LineChart } from "./Charts";
import { useLab } from "./LabProvider";
import { ModelPanel } from "./ModelPanel";
import { UploadDropZone } from "./Upload";

interface Row {
  level: number;
  score: number;
  sim: number;
  ease: number;
  retained: number;
  ppl: number | null;
  text: string;
}

const LEVELS = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];

export function Sweep() {
  const lab = useLab();
  const [sampleId, setSampleId] = useState(SAMPLES[1].id);
  const [text, setText] = useState(SAMPLES[1].text);
  const [scrub, setScrub] = useState(false);
  const [seed, setSeed] = useState(7);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [busy, setBusy] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [simMethod, setSimMethod] = useState<"embedding" | "lexical">("lexical");

  const runSweep = async () => {
    setRows(null);
    setSelected(null);
    const base = scrub ? ruleBasedScrub(text).text : text;
    const out: Row[] = [];
    for (const level of LEVELS) {
      setBusy(level + 1);
      const t = perturb(base, lab.freq, { aggressiveness: level, seed });
      const [a, sim] = await Promise.all([lab.analyze(t.text), lab.similarity(text, t.text)]);
      setSimMethod(sim.method);
      out.push({
        level,
        score: a.result.score,
        sim: sim.value,
        ease: a.metrics.fleschReadingEase,
        retained: retainedShare(text, t.text),
        ppl: a.metrics.perplexity ?? null,
        text: t.text,
      });
    }
    setRows(out);
    setBusy(0);
  };

  const evadeAt = rows?.find((r) => r.score < THRESHOLD)?.level;
  const breakAt = rows?.find((r) => r.sim < 0.75)?.level;

  return (
    <div className="space-y-6">
      <section>
        <h1 className="font-serif text-3xl">Find the breaking point</h1>
        <p className="mt-2 max-w-3xl text-ink-2">
          Run the same text through the perturbation engine at every aggressiveness level from 0 to 100. Watch the detector
          score fall, and watch where meaning and readability give way. The gap between the two lines is the question for
          seminar.
        </p>
      </section>

      <div className="card space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <select
            className="input w-auto"
            value={sampleId}
            onChange={(e) => {
              setSampleId(e.target.value);
              setText(SAMPLES.find((s) => s.id === e.target.value)?.text ?? text);
            }}
          >
            {sampleId === "custom" && <option value="custom">Your text / uploaded file</option>}
            {SAMPLES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={scrub} onChange={(e) => setScrub(e.target.checked)} /> Scrub first
          </label>
          <label className="flex items-center gap-2 text-sm">
            Seed <input type="number" className="input w-20" value={seed} onChange={(e) => setSeed(+e.target.value || 0)} />
          </label>
          <button className="btn btn-primary" onClick={runSweep} disabled={busy > 0 || !text.trim()}>
            {busy ? `Running level ${busy - 1}…` : "Run sweep (11 levels)"}
          </button>
        </div>
        <UploadDropZone
          onText={(t) => {
            setText(t);
            setSampleId("custom");
          }}
        >
          <textarea className="input h-40 font-serif" value={text} onChange={(e) => setText(e.target.value)} />
        </UploadDropZone>
      </div>

      {rows && (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="card">
              <div className="text-xs font-medium text-ink-2">Detector beaten at</div>
              <div className="mt-1 font-serif text-2xl">{evadeAt == null ? "never" : `aggressiveness ${evadeAt}`}</div>
            </div>
            <div className="card">
              <div className="text-xs font-medium text-ink-2">Meaning below 75% at</div>
              <div className="mt-1 font-serif text-2xl">{breakAt == null ? "never" : `aggressiveness ${breakAt}`}</div>
            </div>
            <div className="card">
              <div className="text-xs font-medium text-ink-2">Usable window</div>
              <div className="mt-1 font-serif text-2xl">
                {evadeAt == null ? "none" : breakAt == null ? `${evadeAt}–100` : evadeAt < breakAt ? `${evadeAt}–${breakAt - 10}` : "none"}
              </div>
              <div className="text-xs text-ink-3">Levels that evade while keeping ≥75% meaning</div>
            </div>
          </div>
          <div className="card">
            <h2 className="card-title">Evasion vs. quality across aggressiveness</h2>
            <div className="mt-3">
              <LineChart
                x={LEVELS}
                xLabel="Aggressiveness"
                threshold={THRESHOLD}
                series={[
                  { key: "score", label: "Detector AI-likeness", color: "#f47230", values: rows.map((r) => r.score) },
                  {
                    key: "sim",
                    label: simMethod === "embedding" ? "Meaning kept (embeddings)" : "Meaning kept (word overlap)",
                    color: "#257de0",
                    values: rows.map((r) => r.sim),
                  },
                  { key: "ease", label: "Reading ease (Flesch ÷ 100)", color: "#00b894", dash: "5 4", values: rows.map((r) => clamp(r.ease / 100)) },
                ]}
              />
            </div>
          </div>
          <div className="card overflow-x-auto">
            <h2 className="card-title">Table view · click a row to read that output</h2>
            <table className="mt-3 w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs text-ink-3">
                  <th className="py-2">Level</th>
                  <th className="py-2 text-right">AI-likeness</th>
                  {rows.some((r) => r.ppl != null) && <th className="py-2 text-right">Perplexity</th>}
                  <th className="py-2 text-right">Meaning kept</th>
                  <th className="py-2 text-right">Reading ease</th>
                  <th className="py-2 text-right">Words untouched</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr
                    key={r.level}
                    onClick={() => setSelected(i)}
                    className={`cursor-pointer border-b border-line/60 hover:bg-paper ${selected === i ? "bg-accent-soft" : ""}`}
                  >
                    <td className="py-1.5">{r.level}</td>
                    <td className={`py-1.5 text-right tabular-nums ${r.score >= THRESHOLD ? "text-bad" : "text-good"}`}>
                      {Math.round(r.score * 100)}% {r.score >= THRESHOLD ? "▲" : "●"}
                    </td>
                    {rows.some((x) => x.ppl != null) && <td className="py-1.5 text-right tabular-nums">{r.ppl?.toFixed(1) ?? "–"}</td>}
                    <td className="py-1.5 text-right tabular-nums">{Math.round(r.sim * 100)}%</td>
                    <td className="py-1.5 text-right tabular-nums">{r.ease.toFixed(0)}</td>
                    <td className="py-1.5 text-right tabular-nums">{Math.round(r.retained * 100)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {selected != null && (
              <div className="mt-4 rounded-lg bg-paper p-4 font-serif leading-relaxed">
                <div className="mb-2 font-sans text-xs font-semibold text-ink-2">OUTPUT AT AGGRESSIVENESS {rows[selected].level}</div>
                {rows[selected].text}
              </div>
            )}
          </div>
        </>
      )}
      <ModelPanel compact />
    </div>
  );
}
