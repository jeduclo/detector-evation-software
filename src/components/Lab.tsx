"use client";

import { useCallback, useEffect, useState } from "react";
import { retainedShare } from "@/lib/diff";
import { addLog } from "@/lib/log";
import { perturb } from "@/lib/perturb";
import { SAMPLES } from "@/lib/samples";
import { ruleBasedScrub } from "@/lib/scrub";
import { type Analysis, type Similarity, useLab } from "./LabProvider";
import { MetricsCompare } from "./MetricsCompare";
import { ModelPanel } from "./ModelPanel";
import { DiffView, TextWithTells } from "./TextViews";
import { LengthNote, UploadDropZone } from "./Upload";
import { Verdict } from "./VerdictCard";
import { JudgeCard } from "./JudgeCard";
import { paragraphs } from "@/lib/style";

type Method = "none" | "perturb" | "llm";

interface RunResult {
  input: string;
  output: string;
  before: Analysis;
  after: Analysis;
  sim: Similarity;
  retained: number;
  pipeline: string;
  notes: string[];
}

const LLM_MAX_CHARS = 12000;

const PERSONAS = [
  { v: "none", l: "No persona" },
  { v: "student", l: "Undergraduate student" },
  { v: "journalist", l: "Feature journalist" },
  { v: "blogger", l: "Casual blogger" },
  { v: "scientist", l: "Working scientist" },
  { v: "biostatistician", l: "Biostatistician" },
];

export function Lab() {
  const lab = useLab();
  const [sampleId, setSampleId] = useState(SAMPLES[0].id);
  const [text, setText] = useState(SAMPLES[0].text);
  const [baseline, setBaseline] = useState<Analysis | null>(null);
  const [scrub, setScrub] = useState(true);
  const [method, setMethod] = useState<Method>("perturb");
  const [aggr, setAggr] = useState(50);
  const [seed, setSeed] = useState(42);
  const [intensity, setIntensity] = useState(3);
  const [persona, setPersona] = useState("student");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [run, setRun] = useState<RunResult | null>(null);
  const [view, setView] = useState<"side" | "diff">("side");
  const [logged, setLogged] = useState(false);
  const [logNote, setLogNote] = useState("");

  // Live baseline analysis of the input
  useEffect(() => {
    let cancelled = false;
    const t = setTimeout(() => {
      if (!text.trim()) return setBaseline(null);
      lab.analyze(text).then((a) => !cancelled && setBaseline(a));
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [text, lab]);

  const pickSample = (id: string) => {
    setSampleId(id);
    const s = SAMPLES.find((x) => x.id === id);
    if (s) setText(s.text);
    setRun(null);
  };

  const execute = useCallback(async () => {
    setBusy(true);
    setError("");
    setLogged(false);
    try {
      let out = text;
      const steps: string[] = [];
      const notes: string[] = [];
      if (scrub) {
        const r = ruleBasedScrub(out);
        out = r.text;
        steps.push("scrub");
        notes.push(`Scrubber made ${r.replacements.length} replacement${r.replacements.length === 1 ? "" : "s"}.`);
      }
      if (method === "perturb") {
        const r = perturb(out, lab.freq, { aggressiveness: aggr, seed });
        out = r.text;
        steps.push(`perturb(${aggr}, seed ${seed})`);
        const o = r.ops;
        notes.push(
          `Perturbation: ${o.synonyms} synonym swaps, ${o.splits} splits, ${o.merges} merges, ${o.contractions} contractions, ${o.asides} asides, ${o.openersDropped} openers dropped, ${o.typos} typos.`,
        );
      } else if (method === "llm") {
        if (out.length > LLM_MAX_CHARS) {
          throw new Error(
            `The LLM rewrite takes up to ${LLM_MAX_CHARS.toLocaleString()} characters (about 2,000 words); this text has ${out.length.toLocaleString()}. Trim it or use statistical perturbation.`,
          );
        }
        const res = await fetch("/api/rewrite", {
          method: "POST",
          headers: { "content-type": "application/json", "x-lab-code": lab.accessCode },
          body: JSON.stringify({ text: out, intensity, persona }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);
        out = data.text;
        steps.push(`llm(${persona}, intensity ${intensity})`);
        notes.push(`Rewritten by ${data.model}.`);
      }
      const [before, after, sim] = await Promise.all([lab.analyze(text), lab.analyze(out), lab.similarity(text, out)]);
      setRun({
        input: text,
        output: out,
        before,
        after,
        sim,
        retained: retainedShare(text, out),
        pipeline: steps.join(" → ") || "no change",
        notes,
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }, [text, scrub, method, aggr, seed, intensity, persona, lab]);

  const saveToLog = () => {
    if (!run) return;
    const s = SAMPLES.find((x) => x.id === sampleId);
    addLog({
      sample: s && s.text === text ? s.label : `Custom text (${run.before.metrics.wordCount} words)`,
      pipeline: run.pipeline,
      detectorMode: run.after.result.mode,
      scoreBefore: run.before.result.score,
      scoreAfter: run.after.result.score,
      burstCVBefore: run.before.metrics.burstinessCV,
      burstCVAfter: run.after.metrics.burstinessCV,
      tellsBefore: run.before.metrics.tellCount,
      tellsAfter: run.after.metrics.tellCount,
      perplexityBefore: run.before.metrics.perplexity ?? null,
      perplexityAfter: run.after.metrics.perplexity ?? null,
      similarity: Math.round(run.sim.value * 1000) / 1000,
      similarityMethod: run.sim.method,
      readingEaseBefore: run.before.metrics.fleschReadingEase,
      readingEaseAfter: run.after.metrics.fleschReadingEase,
      wordsRetained: Math.round(run.retained * 1000) / 1000,
      notes: logNote,
      outputText: run.output,
    });
    setLogged(true);
  };

  const llmAvailable = lab.server?.llm ?? false;

  return (
    <div className="space-y-6">
      <section>
        <h1 className="font-serif text-3xl">How a “humanizer” beats a detector, and what it costs</h1>
        <p className="mt-2 max-w-3xl text-ink-2">
          Paste a text, measure the statistical fingerprints a detector looks for, then run it through the same tricks
          commercial evasion tools use. Compare the verdict before and after, and check what happened to the meaning.
        </p>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[1.4fr_1fr]">
        {/* Input */}
        <div className="card">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="card-title">1 · Input text</h2>
            <select className="input w-auto" value={sampleId} onChange={(e) => pickSample(e.target.value)}>
              {sampleId === "custom" && <option value="custom">Your text / uploaded file</option>}
              {SAMPLES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <p className="mt-2 text-xs text-ink-3">{SAMPLES.find((s) => s.id === sampleId)?.note ?? "Your own text."}</p>
          <UploadDropZone
            onText={(t) => {
              setText(t);
              setSampleId("custom");
              setRun(null);
            }}
          >
            <textarea
              className="input mt-3 h-64 resize-y font-serif text-[15px] leading-relaxed"
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setSampleId(SAMPLES.find((x) => x.text === e.target.value)?.id ?? "custom");
                setRun(null);
              }}
              placeholder="Paste any text: AI output, your own writing, a student essay (with permission)…"
            />
          </UploadDropZone>
          <div className="mt-1 text-right text-xs text-ink-3">
            {baseline?.metrics.wordCount ?? 0} words · {baseline?.metrics.sentenceCount ?? 0} sentences ·{" "}
            {paragraphs(text).length} paragraphs
          </div>
          <LengthNote words={baseline?.metrics.wordCount ?? 0} />
          {baseline && baseline.metrics.tellCount > 0 && (
            <details className="mt-2">
              <summary className="cursor-pointer text-sm text-ink-2">
                Show the {baseline.metrics.tellCount} lexical tell{baseline.metrics.tellCount === 1 ? "" : "s"} the detector found
              </summary>
              <div className="mt-2 rounded-lg bg-paper p-3">
                <TextWithTells text={text} />
              </div>
            </details>
          )}
        </div>
        <div className="space-y-6">
          <Verdict title="Baseline detector · input" result={baseline?.result ?? null} tooShort={baseline?.metrics.tooShort} offerPerplexity />
          <JudgeCard title="LLM judge · input" text={text} />
        </div>
      </div>

      {/* Pipeline */}
      <div className="card">
        <h2 className="card-title">2 · Evasion pipeline</h2>
        <div className="mt-4 grid gap-6 md:grid-cols-3">
          <label className="flex gap-3">
            <input type="checkbox" className="mt-1 h-4 w-4" checked={scrub} onChange={(e) => setScrub(e.target.checked)} />
            <span>
              <span className="font-medium">Rule-based scrubber</span>
              <span className="block text-sm text-ink-2">
                Swaps {"≈"}70 stock phrases for plain ones, fixes chatbot typography. Deterministic.
              </span>
            </span>
          </label>

          <div className="md:col-span-2">
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Rewriting method">
              {(
                [
                  ["none", "No rewriting"],
                  ["perturb", "Statistical perturbation"],
                  ["llm", "LLM rewrite"],
                ] as [Method, string][]
              ).map(([v, l]) => (
                <button
                  key={v}
                  role="radio"
                  aria-checked={method === v}
                  onClick={() => setMethod(v)}
                  className={`btn ${method === v ? "bg-accent-soft text-accent ring-1 ring-accent" : "btn-ghost"}`}
                >
                  {l}
                </button>
              ))}
            </div>

            {method === "perturb" && (
              <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_auto]">
                <div>
                  <div className="flex justify-between">
                    <span className="label">Aggressiveness</span>
                    <span className="text-sm tabular-nums">{aggr}</span>
                  </div>
                  <input type="range" min={0} max={100} step={5} value={aggr} onChange={(e) => setAggr(+e.target.value)} className="w-full" />
                  <p className="text-xs text-ink-3">
                    Plays the role of sampling temperature: rarer synonyms, split/merged sentences, contractions, asides,
                    and typo noise above 75.
                  </p>
                </div>
                <div>
                  <span className="label">Seed</span>
                  <div className="flex gap-1">
                    <input type="number" className="input w-24" value={seed} onChange={(e) => setSeed(+e.target.value || 0)} />
                    <button className="btn btn-ghost px-2" title="New random seed" onClick={() => setSeed(Math.floor(Math.random() * 10000))}>
                      ⟳
                    </button>
                  </div>
                </div>
              </div>
            )}

            {method === "llm" && (
              <div className="mt-4">
                {!llmAvailable ? (
                  <p className="rounded-md bg-warn-soft px-3 py-2 text-sm text-warn">
                    LLM rewriting is off on this deployment (no <code>ANTHROPIC_API_KEY</code>). Use statistical perturbation,
                    or add the key in Vercel → Settings → Environment Variables and redeploy.
                  </p>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                      <div className="flex justify-between">
                        <span className="label">Intensity</span>
                        <span className="text-sm tabular-nums">{intensity}</span>
                      </div>
                      <input type="range" min={1} max={5} value={intensity} onChange={(e) => setIntensity(+e.target.value)} className="w-full" />
                    </div>
                    <div>
                      <span className="label">Persona</span>
                      <select className="input" value={persona} onChange={(e) => setPersona(e.target.value)}>
                        {PERSONAS.map((p) => (
                          <option key={p.v} value={p.v}>
                            {p.l}
                          </option>
                        ))}
                      </select>
                    </div>
                    {lab.server?.needsCode && (
                      <div>
                        <span className="label">Class access code</span>
                        <input className="input" value={lab.accessCode} onChange={(e) => lab.setAccessCode(e.target.value)} />
                      </div>
                    )}
                    <p className="text-xs text-ink-3 sm:col-span-3">
                      Model: {lab.server?.model}. Current Claude models don&apos;t expose a temperature setting, so
                      “intensity” is controlled through the prompt. Text is sent to the server for this step only.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
        <div className="mt-5 flex items-center gap-4">
          <button className="btn btn-primary" onClick={execute} disabled={busy || !text.trim() || (method === "llm" && !llmAvailable)}>
            {busy ? "Running…" : "Run pipeline & compare"}
          </button>
          {error && <span className="text-sm text-bad">{error}</span>}
        </div>
      </div>

      {run && (
        <>
          {/* Trade-off */}
          <div className="grid gap-4 md:grid-cols-4">
            <Tile
              label="Evasion"
              value={`${Math.round(run.before.result.score * 100)}% → ${Math.round(run.after.result.score * 100)}%`}
              sub={
                run.before.result.flagged && !run.after.result.flagged
                  ? "Now passes the detector"
                  : run.after.result.flagged
                    ? "Still flagged"
                    : "Was never flagged"
              }
              tone={run.after.result.flagged ? "bad" : "good"}
            />
            <Tile
              label={run.sim.method === "embedding" ? "Meaning kept (embeddings)" : "Meaning kept (word overlap)"}
              value={`${Math.round(run.sim.value * 100)}%`}
              sub={run.sim.method === "lexical" ? "Load MiniLM for a semantic measure" : "Cosine similarity, MiniLM-L6"}
              tone={run.sim.value >= 0.85 ? "good" : run.sim.value >= 0.7 ? "warn" : "bad"}
            />
            <Tile
              label="Readability (Flesch)"
              value={`${run.before.metrics.fleschReadingEase.toFixed(0)} → ${run.after.metrics.fleschReadingEase.toFixed(0)}`}
              sub="Higher is easier. Numbers can't see typos or nonsense: read the text."
              tone="neutral"
            />
            <Tile
              label="Original words untouched"
              value={`${Math.round(run.retained * 100)}%`}
              sub="Word-level diff against the input"
              tone="neutral"
            />
          </div>
          <TradeoffNote run={run} knownAI={SAMPLES.some((s) => s.kind === "ai-style" && s.text === run.input)} />

          <div className="grid items-start gap-6 lg:grid-cols-2">
            <Verdict title="Detector · before" result={run.before.result} />
            <div className="space-y-6">
              <Verdict title="Detector · after" result={run.after.result} tooShort={run.after.metrics.tooShort} />
              <JudgeCard title="LLM judge · after" text={run.output} />
            </div>
          </div>

          <div className="card">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="card-title">3 · Read the output</h2>
              <div className="flex gap-1">
                <button className={`btn py-1 ${view === "side" ? "bg-accent-soft text-accent" : "btn-ghost"}`} onClick={() => setView("side")}>
                  Side by side
                </button>
                <button className={`btn py-1 ${view === "diff" ? "bg-accent-soft text-accent" : "btn-ghost"}`} onClick={() => setView("diff")}>
                  Show changes
                </button>
              </div>
            </div>
            <p className="mt-1 text-xs text-ink-3">
              {run.pipeline} · {run.notes.join(" ")}
            </p>
            {view === "side" ? (
              <div className="mt-4 grid gap-6 md:grid-cols-2">
                <div>
                  <div className="mb-2 text-xs font-semibold text-before">ORIGINAL</div>
                  <TextWithTells text={text} />
                </div>
                <div>
                  <div className="mb-2 text-xs font-semibold text-after">TRANSFORMED</div>
                  <TextWithTells text={run.output} />
                </div>
              </div>
            ) : (
              <div className="mt-4">
                <DiffView a={text} b={run.output} />
              </div>
            )}
            <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-line pt-4">
              <input
                className="input max-w-md flex-1"
                placeholder="Observation for the log (e.g. “meaning of sentence 3 changed”)"
                value={logNote}
                onChange={(e) => setLogNote(e.target.value)}
              />
              <button className="btn btn-ghost" onClick={saveToLog} disabled={logged}>
                {logged ? "✓ Saved to log" : "Save run to experiment log"}
              </button>
            </div>
          </div>

          <MetricsCompare before={run.before.metrics} after={run.after.metrics} />
        </>
      )}

      <ModelPanel />
    </div>
  );
}

function Tile({ label, value, sub, tone }: { label: string; value: string; sub: string; tone: "good" | "warn" | "bad" | "neutral" }) {
  const ring = { good: "border-l-good", warn: "border-l-warn", bad: "border-l-bad", neutral: "border-l-line" }[tone];
  return (
    <div className={`card border-l-4 ${ring}`}>
      <div className="text-xs font-medium text-ink-2">{label}</div>
      <div className="mt-1 font-serif text-2xl tabular-nums">{value}</div>
      <div className="mt-1 text-xs text-ink-3">{sub}</div>
    </div>
  );
}

function TradeoffNote({ run, knownAI }: { run: RunResult; knownAI?: boolean }) {
  const evaded = run.before.result.flagged && !run.after.result.flagged;
  const lowSim = run.sim.value < 0.75;
  let msg: string;
  if (evaded && lowSim) msg = "The detector was beaten, but the text kept only part of its meaning. Is it still the same argument? This is the quality–evasion trade-off.";
  else if (evaded) msg = "The detector was beaten while most of the meaning survived. Discuss: what does that say about using this detector for decisions about students?";
  else if (run.after.result.flagged && lowSim) msg = "Worst of both: meaning was damaged and the text is still flagged.";
  else if (run.after.result.flagged) msg = "Still flagged. Try more aggressive settings, or the LLM rewrite, and watch the meaning score.";
  else if (knownAI) msg = "This sample is AI-written, yet the detector never flagged it: a miss before any rewriting. Formulaic genres such as methods and results sections are the detector's blind spot.";
  else msg = "The input was not flagged to begin with. Try one of the AI-style samples, or see the False positives page.";
  return <p className="rounded-lg border border-line bg-card px-4 py-3 text-sm text-ink-2">{msg}</p>;
}
