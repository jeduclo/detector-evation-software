import type { Metrics } from "@/lib/metrics";

type Row = {
  label: string;
  get: (m: Metrics) => number | null | undefined;
  digits: number;
  humanDir: "up" | "down" | null; // which direction the detector reads as "more human"
  hint: string;
};

const ROWS: Row[] = [
  { label: "Perplexity (GPT-2)", get: (m) => m.perplexity, digits: 1, humanDir: "up", hint: "Higher = less predictable to a language model" },
  { label: "Classifier P(AI)", get: (m) => (m.classifierAI == null ? null : m.classifierAI * 100), digits: 0, humanDir: "down", hint: "RoBERTa detector, percent" },
  { label: "Burstiness (CV)", get: (m) => m.burstinessCV, digits: 2, humanDir: "up", hint: "Sentence-length SD ÷ mean" },
  { label: "Burstiness (SD, words)", get: (m) => m.burstinessSD, digits: 1, humanDir: null, hint: "The Python lab's original measure (not used: depends on average length)" },
  { label: "Sentences 12–30 words (%)", get: (m) => m.style.midLengthShare * 100, digits: 0, humanDir: "down", hint: "Share of 'safe'-length sentences" },
  { label: "Chat-model vocabulary / 100 words", get: (m) => m.style.aiVocabPer100, digits: 1, humanDir: "down", hint: "crucial, comprehensive, ensure, insights…" },
  { label: "Stock phrases & artifacts", get: (m) => m.tellCount, digits: 0, humanDir: "down", hint: "Count of lexical tells and placeholders" },
  { label: "Lists of three / sentence", get: (m) => m.style.triadsPerSentence, digits: 2, humanDir: "down", hint: "\"X, Y, and Z\"" },
  { label: "Em-dashes / 100 words", get: (m) => m.style.emDashPer100, digits: 2, humanDir: "down", hint: "—" },
  { label: "Specifics / 100 words", get: (m) => m.style.specificityPer100, digits: 1, humanDir: "up", hint: "Digits and brackets: numbers, dates, citations" },
  { label: "Formulaic openers (%)", get: (m) => m.style.stockOpenerShare * 100, digits: 0, humanDir: "down", hint: "This/It/The/In/However…" },
  { label: "Hedges / 100 words", get: (m) => m.style.hedgesPer100, digits: 1, humanDir: "down", hint: "can, may, often, typically…" },
  { label: "Paragraph length spread (CV)", get: (m) => m.style.paragraphCV, digits: 2, humanDir: null, hint: "Shown, not scored: couldn't be validated on the benchmark" },
  { label: "Word rarity (bits/word)", get: (m) => m.wordRarity, digits: 2, humanDir: null, hint: "Unigram surprisal. Shown, not used by the detector" },
  { label: "Lexical diversity (MATTR)", get: (m) => m.lexicalDiversity, digits: 3, humanDir: null, hint: "Unique-word ratio, 50-word window" },
  { label: "Flesch reading ease", get: (m) => m.fleschReadingEase, digits: 0, humanDir: null, hint: "Higher = easier to read" },
  { label: "Flesch–Kincaid grade", get: (m) => m.fleschKincaidGrade, digits: 1, humanDir: null, hint: "US school grade" },
  { label: "Words / sentences", get: (m) => m.wordCount, digits: 0, humanDir: null, hint: "" },
];

export function MetricsCompare({ before, after }: { before: Metrics; after: Metrics }) {
  return (
    <div className="card overflow-x-auto">
      <h3 className="card-title">Before vs. after: every measurement</h3>
      <table className="mt-3 w-full text-sm">
        <thead>
          <tr className="border-b border-line text-left text-xs text-ink-3">
            <th className="py-2 font-medium">Metric</th>
            <th className="py-2 text-right font-medium">
              <span className="mr-1 inline-block h-2 w-2 rounded-full bg-before" />
              Before
            </th>
            <th className="py-2 text-right font-medium">
              <span className="mr-1 inline-block h-2 w-2 rounded-full bg-after" />
              After
            </th>
            <th className="py-2 text-right font-medium">Change</th>
            <th className="py-2 pl-4 font-medium">Detector reads it as</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map((r) => {
            const b = r.get(before);
            const a = r.get(after);
            if (b == null && a == null) return null;
            const isWords = r.label.startsWith("Words");
            const d = a != null && b != null ? a - b : null;
            let reading = "";
            let cls = "text-ink-3";
            if (d != null && r.humanDir && Math.abs(d) > 1e-9) {
              const human = (d > 0) === (r.humanDir === "up");
              reading = human ? "more human" : "more AI-like";
              cls = human ? "text-good" : "text-bad";
            }
            return (
              <tr key={r.label} className="border-b border-line/60" title={r.hint}>
                <td className="py-2">
                  {r.label}
                  {r.hint && <div className="text-[11px] text-ink-3">{r.hint}</div>}
                </td>
                <td className="py-2 text-right tabular-nums">
                  {isWords ? `${before.wordCount} / ${before.sentenceCount}` : b?.toFixed(r.digits) ?? "–"}
                </td>
                <td className="py-2 text-right tabular-nums">
                  {isWords ? `${after.wordCount} / ${after.sentenceCount}` : a?.toFixed(r.digits) ?? "–"}
                </td>
                <td className="py-2 text-right tabular-nums text-ink-2">
                  {isWords || d == null ? "" : `${d > 0 ? "+" : ""}${d.toFixed(r.digits)}`}
                </td>
                <td className={`py-2 pl-4 text-xs ${cls}`}>{reading}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
