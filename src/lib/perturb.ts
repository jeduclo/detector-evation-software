import { SYNONYMS } from "./synonyms";
import { matchCase, splitSentences, words } from "./text";
import { countOf, type FreqTable } from "./wordfreq";

// Module 3, method 2: non-LLM statistical perturbation. Everything is driven by
// one "aggressiveness" dial (0-100) and a seed, so any run can be reproduced.
// Each operation targets a specific detector fingerprint:
//   synonym swaps (rarer words)  -> raise perplexity / word rarity
//   split + merge sentences      -> raise burstiness
//   contractions, asides         -> look less formal
//   typo noise (above 75 only)   -> wrecks tokenisation, and quality with it
//
// Every decision draws its own random number from (seed, position), so with a
// fixed seed a higher aggressiveness applies a superset of the edits made at a
// lower one. That keeps the breaking-point sweep smooth instead of noisy.

export interface PerturbOptions {
  aggressiveness: number; // 0..100
  seed: number;
}

export interface PerturbResult {
  text: string;
  ops: Record<string, number>;
}

/** Deterministic uniform [0,1) from a seed and a string key (FNV-1a + xorshift mix). */
function chance(seed: number, key: string): number {
  let h = 2166136261 ^ seed;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 13;
  h = Math.imul(h, 0x5bd1e995);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

const CONTRACTIONS: [RegExp, string][] = [
  [/\b(it|that|there|what) is\b/i, "$1's"],
  [/\bdo not\b/i, "don't"],
  [/\bdoes not\b/i, "doesn't"],
  [/\bcan ?not\b/i, "can't"],
  [/\bwill not\b/i, "won't"],
  [/\bis not\b/i, "isn't"],
  [/\bare not\b/i, "aren't"],
  [/\bthey are\b/i, "they're"],
  [/\bwe are\b/i, "we're"],
  [/\byou are\b/i, "you're"],
  [/\bshould not\b/i, "shouldn't"],
  [/\bwould not\b/i, "wouldn't"],
];

const ASIDES = [
  "That part matters.",
  "Not ideal.",
  "Worth thinking about.",
  "Simple as that.",
  "Big deal, honestly.",
  "Hard to argue with.",
  "Easier said than done.",
  "Which is the real problem.",
];

const OPENERS_TO_DROP = /^(?:However|Furthermore|Moreover|Additionally|Also|Therefore|Thus|Overall|Ultimately|In addition),\s+/;

export function perturb(input: string, freq: FreqTable | null, opts: PerturbOptions): PerturbResult {
  const a = Math.min(1, Math.max(0, opts.aggressiveness / 100));
  const r = (key: string) => chance(opts.seed, key);
  const ops: Record<string, number> = { synonyms: 0, contractions: 0, splits: 0, merges: 0, asides: 0, openersDropped: 0, typos: 0 };
  if (a === 0) return { text: input, ops };

  // Keep the original paragraph separators (blank lines, or single line breaks
  // in text pasted from Word/PDF) so the output has the same layout.
  const blocks = input.split(/(\n\s*\n|\n)/);
  const out = blocks.map((para, pi) => {
    if (pi % 2 === 1 || !para.trim()) return para;
    // 1. Per-sentence edits: openers, synonyms, contractions
    const sentences = splitSentences(para).map((s0, si) => {
      const id = `${pi}.${si}`;
      let s = s0;
      if (OPENERS_TO_DROP.test(s) && r(`open${id}`) < a * 0.8) {
        ops.openersDropped++;
        const rest = s.replace(OPENERS_TO_DROP, "");
        s = rest[0].toUpperCase() + rest.slice(1);
      }
      let wi = 0;
      s = s.replace(/[A-Za-z]+/g, (w) => {
        const k = `${id}.${wi++}`;
        const cands = SYNONYMS[w.toLowerCase()];
        if (!cands || r(`syn${k}`) >= a * 0.65) return w;
        let pick: string;
        if (freq && r(`rare${k}`) < a) {
          // prefer the least frequent candidate: "less probable synonyms"
          pick = [...cands].sort((x, y) => countOf(freq, x.split(" ")[0]) - countOf(freq, y.split(" ")[0]))[0];
        } else {
          pick = cands[Math.floor(r(`pick${k}`) * cands.length)];
        }
        ops.synonyms++;
        return matchCase(w, pick);
      });
      CONTRACTIONS.forEach(([re, rep], ci) => {
        if (re.test(s) && r(`con${id}.${ci}`) < a * 0.9) {
          ops.contractions++;
          s = s.replace(re, (m) => matchCase(m, m.replace(re, rep)));
        }
      });
      return s;
    });

    // 2. Split long sentences at a conjunction: short, punchy follow-ups
    const pieces: { s: string; fromSplit: boolean }[] = [];
    sentences.forEach((s, si) => {
      const m = s.match(/^(.{25,}?),?\s+(and|but|because|which)\s+(.{15,})$/i);
      if (words(s).length >= 16 && m && r(`split${pi}.${si}`) < a) {
        ops.splits++;
        const conj = m[2].toLowerCase();
        const lead = conj === "which" ? "That" : conj === "because" ? "That's because" : conj[0].toUpperCase() + conj.slice(1);
        pieces.push({ s: m[1].replace(/[,;]$/, "") + ".", fromSplit: false }, { s: `${lead} ${m[3]}`, fromSplit: true });
      } else {
        pieces.push({ s, fromSplit: false });
      }
    });

    // 3. Merge some adjacent short sentences into one longer one
    const merged: string[] = [];
    for (let i = 0; i < pieces.length; i++) {
      const cur = pieces[i];
      const next = pieces[i + 1];
      if (
        next &&
        !cur.fromSplit &&
        !next.fromSplit &&
        words(cur.s).length < 14 &&
        words(next.s).length < 14 &&
        r(`merge${pi}.${i}`) < a * 0.45
      ) {
        ops.merges++;
        const joiner = r(`join${pi}.${i}`) < 0.5 ? "; " : " - and ";
        // Lower-case the next sentence's first letter, unless it is "I" or "I'm" etc.
        const nextStart = /^I\b/.test(next.s) ? next.s : next.s[0].toLowerCase() + next.s.slice(1);
        merged.push(cur.s.replace(/[.!?]$/, "") + joiner + nextStart);
        i++;
      } else {
        merged.push(cur.s);
      }
    }

    // 4. Short human-sounding asides (words the author never wrote)
    const withAsides: string[] = [];
    merged.forEach((s, i) => {
      withAsides.push(s);
      if (r(`aside${pi}.${i}`) < a * a * 0.3) {
        ops.asides++;
        withAsides.push(ASIDES[Math.floor(r(`asidePick${pi}.${i}`) * ASIDES.length)]);
      }
    });

    let text = withAsides.join(" ");

    // 5. Typo noise: only above 75% aggressiveness
    if (a > 0.75) {
      let wi = 0;
      text = text.replace(/[a-z]{5,}/g, (w) => {
        const k = `${pi}.${wi++}`;
        if (r(`typo${k}`) >= (a - 0.75) * 0.25) return w;
        ops.typos++;
        const i = 1 + Math.floor(r(`typoAt${k}`) * (w.length - 3));
        return w.slice(0, i) + w[i + 1] + w[i] + w.slice(i + 2);
      });
    }
    return text;
  });

  return { text: out.join(""), ops };
}
