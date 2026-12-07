import { words } from "./text";

// Fallback semantic-similarity measure used when the embedding model is off:
// cosine similarity of content-word counts (stop words removed, crude stemming).
// It under-rates synonym swaps (different words, same meaning), which is worth
// pointing out to students when they compare it with the neural score.

const STOP = new Set(
  "a an the and or but if so of to in on at by for with from as is are was were be been being it its this that these those there their they them we our you your i he she his her not no do does did have has had can could will would should may might must also just than then very more most such into about over".split(" "),
);

function stem(w: string): string {
  return w.replace(/'s$/, "").replace(/(?:ing|ed|es|s|ly)$/, "");
}

function bag(text: string): Map<string, number> {
  const m = new Map<string, number>();
  for (const w of words(text)) {
    if (STOP.has(w) || w.length < 3) continue;
    const s = stem(w);
    m.set(s, (m.get(s) ?? 0) + 1);
  }
  return m;
}

export function lexicalSimilarity(a: string, b: string): number {
  const A = bag(a);
  const B = bag(b);
  let dot = 0;
  for (const [k, v] of A) dot += v * (B.get(k) ?? 0);
  const norm = (m: Map<string, number>) => Math.sqrt([...m.values()].reduce((x, v) => x + v * v, 0));
  const d = norm(A) * norm(B);
  return d ? dot / d : 0;
}
