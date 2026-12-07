// Word-frequency table (SUBTLEX-US, top 25k words) used for the "word rarity"
// metric and for picking rarer synonyms in the perturbation engine.

export interface FreqTable {
  total: number;
  minCount: number;
  words: Record<string, number>;
}

let cache: Promise<FreqTable> | null = null;

export function loadFreq(): Promise<FreqTable> {
  if (!cache) {
    cache = fetch("/data/wordfreq.json")
      .then((r) => {
        if (!r.ok) throw new Error(`wordfreq.json: HTTP ${r.status}`);
        return r.json() as Promise<FreqTable>;
      })
      .catch((e) => {
        cache = null;
        throw e;
      });
  }
  return cache;
}

/** Count for a word; unseen words get half the smallest count in the table. */
export function countOf(freq: FreqTable, word: string): number {
  return freq.words[word.toLowerCase()] ?? freq.minCount / 2;
}

/** Surprisal in bits: -log2 p(word) under a unigram model. */
export function surprisal(freq: FreqTable, word: string): number {
  return -Math.log2(countOf(freq, word) / freq.total);
}
