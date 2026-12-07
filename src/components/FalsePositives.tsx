"use client";

import { useEffect, useState } from "react";
import { SAMPLES } from "@/lib/samples";
import { type Analysis, useLab } from "./LabProvider";
import { ModelPanel } from "./ModelPanel";
import { LengthNote, UploadDropZone } from "./Upload";
import { Verdict } from "./VerdictCard";

export function FalsePositives() {
  const lab = useLab();
  const [text, setText] = useState("");
  const [mine, setMine] = useState<Analysis | null>(null);
  const [gallery, setGallery] = useState<{ id: string; a: Analysis }[]>([]);
  const [students, setStudents] = useState(300);
  const [essays, setEssays] = useState(4);
  const [fpr, setFpr] = useState(2);

  useEffect(() => {
    let cancel = false;
    Promise.all(SAMPLES.filter((s) => s.kind === "human").map(async (s) => ({ id: s.id, a: await lab.analyze(s.text) }))).then(
      (g) => !cancel && setGallery(g),
    );
    return () => {
      cancel = true;
    };
  }, [lab]);

  useEffect(() => {
    let cancel = false;
    const t = setTimeout(() => {
      if (!text.trim()) return setMine(null);
      lab.analyze(text).then((a) => !cancel && setMine(a));
    }, 350);
    return () => {
      cancel = true;
      clearTimeout(t);
    };
  }, [text, lab]);

  const checks = students * essays;
  const wrongly = (checks * fpr) / 100;
  const pAtLeastOnce = 1 - (1 - fpr / 100) ** essays;

  return (
    <div className="space-y-6">
      <section>
        <h1 className="font-serif text-3xl">Test your own human writing</h1>
        <p className="mt-2 max-w-3xl text-ink-2">
          Detectors flag text that is predictable and evenly paced. A lot of human writing is exactly that: formal essays,
          lab reports, and above all the careful, rule-following English of second-language writers. Paste something you
          wrote yourself and see what the detector makes of it. Nothing you paste here leaves your browser.
        </p>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <div className="card">
          <h2 className="card-title">Your writing</h2>
          <UploadDropZone onText={(t) => setText(t)}>
            <textarea
              className="input mt-3 h-64 font-serif text-[15px] leading-relaxed"
              placeholder="Paste at least ~120 words you wrote without AI help (an old essay, an email, a report), or upload a page…"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </UploadDropZone>
          {mine && <LengthNote words={mine.metrics.wordCount} />}
          {mine && (
            <p className="mt-3 text-sm text-ink-2">
              {mine.result.flagged ? (
                <>
                  <b className="text-bad">Your human writing was flagged.</b> Look at which signals pushed it over the line,
                  then ask: what would it take to prove you wrote it?
                </>
              ) : (
                <>
                  <b className="text-good">Not flagged.</b> Try a more formal piece, or one written in a second language, and
                  compare.
                </>
              )}
            </p>
          )}
        </div>
        <Verdict title="Baseline detector · your text" result={mine?.result ?? null} tooShort={mine?.metrics.tooShort} offerPerplexity />
      </div>

      <div className="card overflow-x-auto">
        <h2 className="card-title">Human-style samples, scored by the same detector</h2>
        <p className="mt-1 text-xs text-ink-3">
          These are simulated examples of common student styles, written for the lab. Real student writing, shared with
          permission, makes a far stronger demonstration.
        </p>
        <table className="mt-3 w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs text-ink-3">
              <th className="py-2">Sample (style)</th>
              <th className="py-2 text-right">AI-likeness</th>
              <th className="py-2 pl-4">Verdict</th>
              <th className="py-2 pl-4">Why it matters</th>
            </tr>
          </thead>
          <tbody>
            {SAMPLES.filter((s) => s.kind === "human").map((s) => {
              const g = gallery.find((x) => x.id === s.id);
              return (
                <tr key={s.id} className="border-b border-line/60 align-top">
                  <td className="py-2 pr-4">
                    <button className="text-left text-accent hover:underline" onClick={() => setText(s.text)}>
                      {s.label}
                    </button>
                  </td>
                  <td className="py-2 text-right tabular-nums">{g ? `${Math.round(g.a.result.score * 100)}%` : "…"}</td>
                  <td className="py-2 pl-4">
                    {g &&
                      (g.a.result.flagged ? (
                        <span className="whitespace-nowrap rounded-full bg-bad-soft px-2 py-0.5 text-xs font-semibold text-bad">▲ False positive</span>
                      ) : (
                        <span className="whitespace-nowrap rounded-full bg-good-soft px-2 py-0.5 text-xs font-semibold text-good">● Correct</span>
                      ))}
                  </td>
                  <td className="py-2 pl-4 text-xs text-ink-2">{s.note}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="card">
        <h2 className="card-title">The base-rate calculator</h2>
        <p className="mt-2 max-w-3xl text-sm text-ink-2">
          Even a detector with a small false-positive rate produces a steady stream of wrongly accused students once it runs
          on every assignment. Set the numbers for your own department.
        </p>
        <div className="mt-4 grid gap-6 md:grid-cols-3">
          <Slider label="Students" value={students} min={20} max={2000} step={20} onChange={setStudents} />
          <Slider label="Assignments checked per student / term" value={essays} min={1} max={12} step={1} onChange={setEssays} />
          <Slider label="False-positive rate (%)" value={fpr} min={0.5} max={20} step={0.5} onChange={setFpr} />
        </div>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="rounded-lg bg-bad-soft p-4">
            <div className="font-serif text-3xl tabular-nums text-bad">{Math.round(wrongly)}</div>
            <div className="text-sm text-ink-2">honest submissions flagged per term (of {checks.toLocaleString()} checked)</div>
          </div>
          <div className="rounded-lg bg-warn-soft p-4">
            <div className="font-serif text-3xl tabular-nums text-warn">{(pAtLeastOnce * 100).toFixed(1)}%</div>
            <div className="text-sm text-ink-2">chance that a student who never uses AI is flagged at least once this term</div>
          </div>
        </div>
        <p className="mt-3 text-xs text-ink-3">
          Published false-positive rates vary widely by detector, text length and writer population, and are consistently
          higher for non-native English writers. Treat any single figure with caution.
        </p>
      </div>
      <ModelPanel compact />
    </div>
  );
}

function Slider(props: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void }) {
  return (
    <div>
      <div className="flex justify-between">
        <span className="label">{props.label}</span>
        <span className="text-sm tabular-nums">{props.value}</span>
      </div>
      <input
        type="range"
        className="w-full"
        min={props.min}
        max={props.max}
        step={props.step}
        value={props.value}
        onChange={(e) => props.onChange(+e.target.value)}
      />
    </div>
  );
}
