import { styleFeatures, type StyleFeatures } from "./style";
import { findTells, type TellMatch } from "./tells";
import { mean, round, splitSentences, stdDev, syllables, words } from "./text";
import { surprisal, type FreqTable } from "./wordfreq";

/** Everything the lab measures about one text. Neural fields are filled in only
 *  when the in-browser models are switched on. */
export interface Metrics {
  wordCount: number;
  sentenceCount: number;
  meanSentenceLength: number;
  burstinessSD: number; // SD of sentence lengths, in words (the Gemini plan's metric)
  burstinessCV: number; // SD / mean: the same thing, independent of average length
  tellCount: number;
  tellsPer100: number;
  tells: TellMatch[];
  artifactCount: number; // placeholders like "[Insert name]" or "As an AI language model"
  fleschReadingEase: number;
  fleschKincaidGrade: number;
  lexicalDiversity: number; // MATTR, window 50
  wordRarity: number | null; // mean unigram surprisal, bits/word
  perplexity?: number | null; // GPT-2 family perplexity (neural)
  classifierAI?: number | null; // RoBERTa OpenAI-detector P(AI) (neural)
  style: StyleFeatures;
  tooShort: boolean;
}

function mattr(tokens: string[], window = 50): number {
  if (tokens.length === 0) return 0;
  if (tokens.length <= window) return new Set(tokens).size / tokens.length;
  const counts = new Map<string, number>();
  for (let i = 0; i < window; i++) counts.set(tokens[i], (counts.get(tokens[i]) ?? 0) + 1);
  let total = counts.size / window;
  let n = 1;
  for (let i = window; i < tokens.length; i++) {
    const out = tokens[i - window];
    const c = counts.get(out)! - 1;
    if (c === 0) counts.delete(out);
    else counts.set(out, c);
    counts.set(tokens[i], (counts.get(tokens[i]) ?? 0) + 1);
    total += counts.size / window;
    n++;
  }
  return total / n;
}

export function computeMetrics(text: string, freq: FreqTable | null): Metrics {
  const sentences = splitSentences(text);
  const tokens = words(text);
  const lengths = sentences.map((s) => words(s).length).filter((n) => n > 0);
  const wc = tokens.length;
  const sc = Math.max(1, lengths.length);
  const msl = wc / sc;
  const sd = stdDev(lengths);
  const syl = tokens.reduce((a, w) => a + syllables(w), 0);
  const tells = findTells(text);
  const fre = wc ? 206.835 - 1.015 * msl - 84.6 * (syl / wc) : 0;
  const fk = wc ? 0.39 * msl + 11.8 * (syl / wc) - 15.59 : 0;
  return {
    wordCount: wc,
    sentenceCount: lengths.length,
    meanSentenceLength: round(msl, 1),
    burstinessSD: round(sd, 2),
    burstinessCV: round(msl ? sd / msl : 0, 3),
    tellCount: tells.length,
    tellsPer100: round(wc ? (tells.length / wc) * 100 : 0, 2),
    tells,
    artifactCount: tells.filter((t) => t.artifact).length,
    fleschReadingEase: round(fre, 1),
    fleschKincaidGrade: round(fk, 1),
    lexicalDiversity: round(mattr(tokens), 3),
    wordRarity: freq && wc ? round(mean(tokens.map((w) => surprisal(freq, w))), 2) : null,
    style: styleFeatures(text),
    tooShort: wc < 80 || lengths.length < 4,
  };
}
