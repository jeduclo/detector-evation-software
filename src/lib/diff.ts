// Word-level diff (longest common subsequence) for highlighting what changed.
// Changes are grouped into readable hunks: if two edits are separated by only
// one or two unchanged words, the whole stretch is shown as one deletion
// followed by one insertion, instead of a word-by-word tangle.

export interface DiffPart {
  type: "same" | "added" | "removed";
  text: string;
}

type Op = { t: "same"; a: string; b: string } | { t: "del"; a: string } | { t: "ins"; b: string };

const tokenize = (s: string) => s.match(/\S+\s*/g) ?? [];
const key = (tok: string) => tok.trim().replace(/[’‘]/g, "'");

function ops(a: string, b: string): Op[] | null {
  const A = tokenize(a);
  const B = tokenize(b);
  const n = A.length;
  const m = B.length;
  if (n * m > 12_000_000) return null;
  const dp: Uint16Array[] = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      dp[i][j] = key(A[i]) === key(B[j]) ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const out: Op[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (key(A[i]) === key(B[j])) out.push({ t: "same", a: A[i++], b: B[j++] });
    else if (dp[i + 1][j] >= dp[i][j + 1]) out.push({ t: "del", a: A[i++] });
    else out.push({ t: "ins", b: B[j++] });
  }
  while (i < n) out.push({ t: "del", a: A[i++] });
  while (j < m) out.push({ t: "ins", b: B[j++] });
  return out;
}

const MIN_ANCHOR = 3; // unchanged words needed to end a hunk

export function wordDiff(a: string, b: string): DiffPart[] {
  const list = ops(a, b);
  if (!list) return [{ type: "removed", text: a }, { type: "added", text: b }];
  const parts: DiffPart[] = [];
  const push = (type: DiffPart["type"], text: string) => {
    if (!text) return;
    const last = parts[parts.length - 1];
    if (last && last.type === type) last.text += text;
    else parts.push({ type, text });
  };
  let k = 0;
  while (k < list.length) {
    const op = list[k];
    if (op.t === "same") {
      push("same", op.b);
      k++;
      continue;
    }
    // Start of a hunk: absorb until MIN_ANCHOR unchanged tokens in a row.
    let del = "";
    let ins = "";
    while (k < list.length) {
      let run = 0;
      while (k + run < list.length && list[k + run].t === "same") run++;
      if (run >= MIN_ANCHOR || k + run >= list.length) break;
      for (let r = 0; r < run; r++) {
        const s = list[k + r] as Extract<Op, { t: "same" }>;
        del += s.a;
        ins += s.b;
      }
      k += run;
      while (k < list.length && list[k].t !== "same") {
        const c = list[k];
        if (c.t === "del") del += c.a;
        else if (c.t === "ins") ins += c.b;
        k++;
      }
    }
    // Keep the trailing space outside the highlight so words don't run together.
    const delTrim = del.replace(/\s+$/, "");
    const insTrim = ins.replace(/\s+$/, "");
    push("removed", delTrim);
    if (delTrim && insTrim) push("same", " ");
    push("added", insTrim);
    push("same", ins.slice(insTrim.length) || del.slice(delTrim.length));
  }
  return parts;
}

/** Share of the original's words that survive unchanged, in order. */
export function retainedShare(a: string, b: string): number {
  const list = ops(a, b);
  const total = tokenize(a).length;
  if (!list || !total) return list ? 1 : 0;
  return list.filter((o) => o.t === "same").length / total;
}
