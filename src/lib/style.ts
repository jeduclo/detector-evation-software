// Style features beyond burstiness and stock phrases. Each one is a cheap,
// explainable count; the detector (detector.ts) learns how much each matters.

import { mean, splitSentences, stdDev, words } from "./text";

/** Words that became much more frequent in writing after chat models arrived
 *  (cf. Liang et al. 2024; Kobak et al. 2024 "excess vocabulary"), plus a few
 *  current-model favourites. Students should extend it. */
export const AI_VOCAB = new Set(
  (
    "delve delves delving showcase showcasing showcases underscore underscores underscored crucial crucially comprehensive " +
    "intricate pivotal notable notably insights insightful enhance enhancing enhances ensure ensuring ensures various " +
    "overall valuable essential effectively additionally foster fostering navigate navigating landscape realm robust " +
    "seamless seamlessly leverage leveraging streamline holistic tailored vibrant dynamic transformative empower empowering " +
    "resonate resonates nuanced multifaceted commendable meticulous meticulously invaluable paramount particularly " +
    "significant significantly potential potentially key journey testament tapestry furthermore moreover ultimately " +
    "importantly diverse framework facilitate facilitating utilize utilizing optimize innovative impactful thoughtful genuinely"
  ).split(" "),
);

const HEDGES = new Set("can may might often typically generally usually potentially could likely tend tends".split(" "));
const STOCK_OPENERS = new Set("this these it the in however additionally overall by while as for with".split(" "));

export interface StyleFeatures {
  aiVocabPer100: number;
  aiVocabFound: string[];
  midLengthShare: number; // share of sentences 12-30 words long
  shortSentenceShare: number; // share of sentences of 6 words or fewer
  triadsPerSentence: number; // "X, Y, and Z" lists
  emDashPer100: number;
  specificityPer100: number; // digits and parentheses (numbers, dates, citations), statistical reporting excluded
  stockOpenerShare: number; // sentences starting with This/It/The/In/However...
  hedgesPer100: number;
  contractionsPer100: number;
  paragraphCount: number;
  paragraphCV: number | null; // spread of paragraph lengths (null under 3 paragraphs)
}

export function paragraphs(text: string): string[] {
  const blocks = text.split(/\n\s*\n/).filter((p) => p.trim());
  // Text pasted from Word or a PDF often uses single line breaks between paragraphs.
  return blocks.length > 1 ? blocks : text.split(/\n/).filter((p) => p.trim());
}

const STAT_REPORT = [
  /\(\s*(?:95|90|99)\s*%\s*(?:CI|confidence interval|CrI)[^)]*\)/gi,
  /\b(?:95|90|99)\s*%\s*(?:CI|confidence interval|CrI)[,:]?\s*-?\d+(?:\.\d+)?\s*(?:–|-|to|,)\s*-?\d+(?:\.\d+)?/gi,
  /\b[pP]\s*[<=>≤≥]\s*0?\.\d+/g,
  /\b(?:a?OR|a?HR|a?RR|IRR|RD|MD|SMD|SD|SE|IQR|ICC|AUC|R2|df|t|z|F|n|N|k|β|beta|χ2|r)\s*(?:\(\d+\))?\s*[=:]\s*-?\d+(?:[.,]\d+)*/g,
  /-?\d+(?:\.\d+)?\s*%/g,
  /-?\d+\.\d+\s*(?:–|-|to)\s*-?\d+\.\d+/g,
];
// Statistical reporting (CIs, p-values, effect sizes, percentages) is a genre convention that
// humans and models both follow, so it is not counted as concrete detail.
export function stripStats(text: string): string {
  const t = STAT_REPORT.reduce((acc, re) => acc.replace(re, " "), text);
  // brackets left holding only numbers or a bare effect label, e.g. "(  vs  )", "(aOR 2.41,  )"
  return t.replace(/\((?:\s*(?:a?OR|a?HR|RR|IRR|vs\.?|adjusted odds ratio|hazard ratio)?[\s\d.,;–-]*)\)/gi, " ");
}

function specificity(text: string, n: number): number {
  const t = stripStats(text);
  return (((t.match(/\d/g) ?? []).length + (t.match(/\(/g) ?? []).length) / n) * 100;
}

export function styleFeatures(text: string): StyleFeatures {
  const tokens = words(text);
  const n = Math.max(1, tokens.length);
  const sentences = splitSentences(text);
  const lens = sentences.map((s) => words(s).length).filter((x) => x > 0);
  const ns = Math.max(1, lens.length);
  const found = tokens.filter((w) => AI_VOCAB.has(w));
  const paras = paragraphs(text).map((p) => words(p).length).filter((x) => x > 0);
  return {
    aiVocabPer100: (found.length / n) * 100,
    aiVocabFound: [...new Set(found)],
    midLengthShare: lens.filter((x) => x >= 12 && x <= 30).length / ns,
    shortSentenceShare: lens.filter((x) => x <= 6).length / ns,
    triadsPerSentence: (text.match(/\b\w+, (?:\w+ ){0,3}\w+,? and \w+/g) ?? []).length / ns,
    // em-dashes, and spaced en-dashes or double hyphens used the same way (not "1914–1918")
    emDashPer100: ((text.match(/—| – | -- /g) ?? []).length / n) * 100,
    specificityPer100: specificity(text, n),
    stockOpenerShare: sentences.filter((s) => STOCK_OPENERS.has(words(s)[0] ?? "")).length / ns,
    hedgesPer100: (tokens.filter((w) => HEDGES.has(w)).length / n) * 100,
    contractionsPer100: (((text.match(/\b\w+['’](?:t|s|re|ve|ll|d|m)\b/gi) ?? []).length) / n) * 100,
    paragraphCount: paras.length,
    paragraphCV: paras.length >= 3 ? stdDev(paras) / mean(paras) : null,
  };
}
