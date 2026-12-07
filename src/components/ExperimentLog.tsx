"use client";

import { useMemo, useSyncExternalStore } from "react";
import { THRESHOLD } from "@/lib/detector";
import { clearLog, downloadCSV, type LogEntry, onLogChange, rawLogSnapshot, removeLog, updateNotes } from "@/lib/log";
import { ScatterChart } from "./Charts";

const GROUPS = [
  { key: "scrub", label: "Scrubber only", color: "#257de0" },
  { key: "perturb", label: "Statistical perturbation", color: "#f47230" },
  { key: "llm", label: "LLM rewrite", color: "#00b894" },
];

function groupOf(p: string): string {
  if (p.includes("llm")) return "llm";
  if (p.includes("perturb")) return "perturb";
  return "scrub";
}

export function ExperimentLog() {
  const raw = useSyncExternalStore(onLogChange, rawLogSnapshot, () => "[]");
  const entries = useMemo<LogEntry[]>(() => {
    try {
      return JSON.parse(raw) as LogEntry[];
    } catch {
      return [];
    }
  }, [raw]);

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl">Experiment log</h1>
          <p className="mt-2 max-w-3xl text-ink-2">
            Every run saved from the Lab lands here. It is stored in this browser only. Export the CSV to hand in with the
            lab write-up, or to pool a whole class&apos;s results in a spreadsheet.
          </p>
        </div>
        <div className="flex gap-2">
          <button className="btn btn-primary" onClick={() => downloadCSV(entries)} disabled={!entries.length}>
            Download CSV
          </button>
          <button
            className="btn btn-ghost"
            disabled={!entries.length}
            onClick={() => {
              if (confirm("Delete every logged run in this browser?")) clearLog();
            }}
          >
            Clear
          </button>
        </div>
      </section>

      {!entries.length ? (
        <div className="card text-ink-2">No runs yet. Run the pipeline on the Lab page and press “Save run to experiment log”.</div>
      ) : (
        <>
          <div className="card">
            <h2 className="card-title">The trade-off, run by run</h2>
            <p className="mt-1 text-sm text-ink-2">
              Bottom-right is what an evasion tool wants: passes the detector and keeps the meaning. Where do your runs land?
            </p>
            <div className="mt-3">
              <ScatterChart
                xLabel="Meaning kept"
                yLabel="AI-likeness after"
                threshold={THRESHOLD}
                groups={GROUPS}
                points={entries.map((e) => ({
                  x: e.similarity,
                  y: e.scoreAfter,
                  group: groupOf(e.pipeline),
                  label: `${e.sample} · ${e.pipeline}`,
                }))}
              />
            </div>
          </div>
          <div className="card overflow-x-auto">
            <h2 className="card-title">Table view</h2>
            <table className="mt-3 w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs text-ink-3">
                  <th className="py-2">When</th>
                  <th className="py-2">Sample · pipeline</th>
                  <th className="py-2 text-right">AI-likeness</th>
                  <th className="py-2 text-right">Burst CV</th>
                  <th className="py-2 text-right">Tells</th>
                  <th className="py-2 text-right">Meaning</th>
                  <th className="py-2 text-right">Ease</th>
                  <th className="py-2 pl-3">Notes</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {entries.map((e) => (
                  <tr key={e.id} className="border-b border-line/60 align-top">
                    <td className="py-2 pr-2 text-xs text-ink-3">{new Date(e.at).toLocaleString()}</td>
                    <td className="py-2 pr-2">
                      <div>{e.sample}</div>
                      <div className="text-xs text-ink-3">
                        {e.pipeline} · {e.detectorMode}
                      </div>
                    </td>
                    <td className="py-2 text-right tabular-nums">
                      {Math.round(e.scoreBefore * 100)}→{Math.round(e.scoreAfter * 100)}%
                    </td>
                    <td className="py-2 text-right tabular-nums">
                      {e.burstCVBefore.toFixed(2)}→{e.burstCVAfter.toFixed(2)}
                    </td>
                    <td className="py-2 text-right tabular-nums">
                      {e.tellsBefore}→{e.tellsAfter}
                    </td>
                    <td className="py-2 text-right tabular-nums" title={e.similarityMethod}>
                      {Math.round(e.similarity * 100)}%{e.similarityMethod === "lexical" ? "*" : ""}
                    </td>
                    <td className="py-2 text-right tabular-nums">
                      {e.readingEaseBefore.toFixed(0)}→{e.readingEaseAfter.toFixed(0)}
                    </td>
                    <td className="py-2 pl-3">
                      <input
                        className="input min-w-48 py-1 text-xs"
                        defaultValue={e.notes}
                        onBlur={(ev) => ev.target.value !== e.notes && updateNotes(e.id, ev.target.value)}
                        placeholder="Add an observation"
                      />
                    </td>
                    <td className="py-2 pl-2">
                      <button className="text-xs text-ink-3 hover:text-bad" onClick={() => removeLog(e.id)} aria-label="Delete run">
                        ✕
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-xs text-ink-3">* meaning measured by word overlap (embedding model was not loaded).</p>
          </div>
        </>
      )}
    </div>
  );
}
