import { MODEL_BIAS, MODEL_FEATURES } from "./detector-model";
import type { Metrics } from "./metrics";
import { round } from "./text";

// The lab's baseline detector: a small logistic regression over explainable
// style signals (trained weights in detector-model.ts), plus optional neural
// signals. Every signal's contribution is shown, so students can see exactly
// why a text was flagged, and argue with it.

export const THRESHOLD = 0.5;

export interface Signal {
  key: string;
  label: string;
  raw: string; // the measured value, formatted
  contribution: number; // log-odds pushed towards AI (+) or human (-)
  explain: string;
}

export interface DetectorResult {
  score: number; // 0..1, P(AI) according to this detector
  flagged: boolean;
  mode: "heuristic" | "neural";
  signals: Signal[];
}

type Key = keyof typeof MODEL_FEATURES;

const clip = (x: number, lim = 3) => Math.max(-lim, Math.min(lim, x));

function z(key: Key, value: number): number {
  const f = MODEL_FEATURES[key];
  return clip((value - f.mean) / f.sd);
}

const pct = (x: number) => `${Math.round(x * 100)}%`;

export function detect(m: Metrics): DetectorResult {
  const s = m.style;
  const signals: Signal[] = [];
  const add = (key: Key, value: number, label: string, raw: string, explain: string) =>
    signals.push({ key, label, raw, contribution: MODEL_FEATURES[key].weight * z(key, value), explain });

  add("burstCV", m.burstinessCV, "Sentence rhythm (burstiness)", `CV ${m.burstinessCV.toFixed(2)}`,
    "How much sentence lengths vary. Even, regular rhythm reads as machine-like; people mix very short and long sentences.");
  add("midLength", s.midLengthShare, "Sentences of 'safe' length", `${pct(s.midLengthShare)} are 12–30 words`,
    "Chat models keep almost every sentence in a comfortable middle band.");
  add("aiVocab", Math.log1p(s.aiVocabPer100), "Chat-model vocabulary", `${s.aiVocabPer100.toFixed(1)} per 100 words`,
    `Words that surged after ChatGPT (crucial, comprehensive, ensure, insights…).${s.aiVocabFound.length ? " Found: " + s.aiVocabFound.slice(0, 8).join(", ") : ""}`);
  add("tells", Math.log1p(m.tellsPer100), "Stock phrases & artifacts", `${m.tellCount} found`,
    "Set phrases and chatbot leftovers (\"it is important to note\", \"[Insert …]\").");
  add("triads", s.triadsPerSentence, "Lists of three", `${s.triadsPerSentence.toFixed(2)} per sentence`,
    "\"X, Y, and Z\" constructions, a favourite rhetorical rhythm of chat models.");
  add("emDash", Math.log1p(s.emDashPer100), "Em-dashes", `${s.emDashPer100.toFixed(2)} per 100 words`,
    "Current chat models use em-dashes heavily. Weight set by hand: many human writers use them too.");
  add("specificity", Math.log1p(s.specificityPer100), "Concrete specifics", `${s.specificityPer100.toFixed(1)} digits/brackets per 100 words`,
    "Numbers, dates, citations and asides in brackets. Generic text without them reads as machine-like. Statistical reporting (p-values, CIs, percentages, effect sizes) is not counted, since every author in that genre writes it.");
  add("stockOpeners", s.stockOpenerShare, "Formulaic sentence openers", `${pct(s.stockOpenerShare)} of sentences`,
    "Sentences starting with This/It/The/In/However/Additionally…");
  add("hedges", s.hedgesPer100, "Hedging", `${s.hedgesPer100.toFixed(1)} per 100 words`,
    "can, may, often, typically, potentially: balanced, non-committal phrasing.");

  if (m.artifactCount > 0) {
    signals.push({
      key: "artifacts",
      label: "Chatbot leftovers",
      raw: `${m.artifactCount} found`,
      contribution: 2.5,
      explain: "Template placeholders (\"[Optional: …]\", \"[Insert name]\") or assistant phrases left in by copy-paste. Hand-set rule: near-certain evidence.",
    });
  }

  if (m.perplexity != null) {
    // Not calibrated on the benchmark (models can't be downloaded in the build
    // environment): ~15 counts as very predictable, ~35 neutral, ~80 human-like.
    const c = clip((1.5 * (Math.log(35) - Math.log(m.perplexity))) / Math.log(35 / 15));
    signals.push({
      key: "perplexity",
      label: "Perplexity (DistilGPT-2)",
      raw: m.perplexity.toFixed(1),
      contribution: c,
      explain: "How surprised a small language model is by each next word. Low perplexity = predictable = flagged.",
    });
  }
  if (m.classifierAI != null) {
    const p = Math.min(0.99, Math.max(0.01, m.classifierAI));
    signals.push({
      key: "classifier",
      label: "Pretrained classifier (RoBERTa)",
      raw: `P(AI) ${pct(m.classifierAI)}`,
      contribution: clip(0.8 * Math.log(p / (1 - p))),
      explain: "OpenAI's 2019 GPT-2 output detector. Trained on GPT-2 text, so it is badly out of date for modern models: a lesson in itself.",
    });
  }

  const logit = MODEL_BIAS + signals.reduce((a, x) => a + x.contribution, 0);
  const score = round(1 / (1 + Math.exp(-logit)), 3);
  signals.sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution));
  return { score, flagged: score >= THRESHOLD, mode: m.perplexity != null || m.classifierAI != null ? "neural" : "heuristic", signals };
}
