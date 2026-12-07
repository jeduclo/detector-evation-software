export const metadata = { title: "How it works · Detector Evasion Lab" };

const ROWS = [
  ["Module 1 · Perplexity", "GPT-2 via transformers + torch", "DistilGPT-2 via Transformers.js, in the browser (optional)", "Word-rarity proxy shown; detector relies on other signals"],
  ["Module 1 · Burstiness", "NumPy SD of sentence lengths", "TypeScript: SD and coefficient of variation", "Always on"],
  ["Module 1 · Classifier", "roberta-base-openai-detector", "Same model, ONNX, in the browser (optional)", "Off"],
  ["Module 2 · Scrubber", "Python regex + JSON blacklist", "TypeScript regex, ~70 patterns (src/lib/tells.ts)", "Always on"],
  ["Module 3 · LLM rewrite", "API or Ollama, temperature/top-p", "Claude API from a Vercel serverless route; intensity + persona via prompt", "Hidden without a key"],
  ["Module 3 · Perturbation", "T5 paraphraser or spaCy + WordNet", "Seeded rule engine: rarer synonyms, split/merge, contractions, noise", "Always on"],
  ["Module 4 · Semantic drift", "sentence-transformers MiniLM", "Same model (Transformers.js), in the browser (optional)", "Content-word overlap"],
  ["Module 4 · Readability", "textstat", "Flesch reading ease and FK grade in TypeScript", "Always on"],
];

export default function Page() {
  return (
    <article className="prose-lab max-w-4xl">
      <h1 className="font-serif text-3xl">How it works</h1>
      <p className="mt-2 text-ink-2">
        The original lab plan used a Python stack (PyTorch, transformers, sentence-transformers, Streamlit). That stack does
        not fit Vercel&apos;s serverless functions: the models and libraries are far larger than the function size limit and
        need a long-running process. This version is written entirely in TypeScript (no Python at all), keeps the same four
        modules and moves each one to where it can run.
      </p>

      <div className="not-prose my-6 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs text-ink-3">
              <th className="py-2 pr-3">Part of the lab</th>
              <th className="py-2 pr-3">Python plan</th>
              <th className="py-2 pr-3">This app</th>
              <th className="py-2">Without models or key</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((r) => (
              <tr key={r[0]} className="border-b border-line/60 align-top">
                {r.map((c, i) => (
                  <td key={i} className={`py-2 pr-3 ${i === 0 ? "font-medium" : "text-ink-2"}`}>
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>Three tiers</h2>
      <ol>
        <li>
          <b>Zero setup (always works).</b> Every metric except perplexity and embeddings is plain TypeScript and runs in the
          browser instantly. The scrubber and perturbation engine are deterministic given a seed, so a class can reproduce
          the same run.
        </li>
        <li>
          <b>In-browser neural models (one click).</b> DistilGPT-2, MiniLM and the RoBERTa detector run on the student&apos;s own
          computer through Transformers.js and WebAssembly. Nothing is sent to a server and nothing costs money. The first
          load downloads about 110 MB (230 MB with the classifier), then the browser caches it. University networks that block
          the Hugging Face CDN will fall back to tier 1.
        </li>
        <li>
          <b>LLM rewriting (needs an API key).</b> A small serverless route calls the Claude API. The key stays on the server.
          Set <code>LAB_ACCESS_CODE</code> so only your class can spend it.
        </li>
      </ol>

      <h2>Long texts and uploads</h2>
      <p>
        Students can paste or upload a full page (.txt, .docx or .pdf, read in the browser and never uploaded to a server).
        The lab is tuned for up to about 2,000 words. To fit the models&apos; input limits, long texts are split on
        sentence boundaries: perplexity reads the first ~1,100 words in 128-token windows, the RoBERTa classifier averages
        ~300-word pieces, and similarity averages ~150-word piece embeddings. The LLM rewrite accepts up to 12,000
        characters. Scanned PDFs (images of text) have no text layer and can&apos;t be read.
      </p>

      <h2>Trade-offs to be aware of</h2>
      <ul>
        <li>
          <b>Perplexity is from DistilGPT-2</b>, a smaller sibling of the GPT-2 used in the Python plan, scored in 128-token
          windows. Absolute values differ from the Python version; the before/after direction is what matters.
        </li>
        <li>
          <b>Without the embedding model, “meaning kept” is word overlap.</b> It under-rates synonym swaps (different words,
          same meaning) and over-rates scrambled text that reuses words. Comparing the two measures is a useful exercise.
        </li>
        <li>
          <b>The detector is a small, transparent model, not a product.</b> It combines nine explainable style signals
          (sentence rhythm, &quot;safe&quot;-length sentences, chat-model vocabulary, stock phrases, lists of three,
          em-dashes, concrete specifics, formulaic openers, hedging) with weights learned from 240 labelled human and
          ChatGPT texts. On held-out texts it catches 84% of ChatGPT texts with 6% false positives; see{" "}
          <code>docs/DETECTOR-EVALUATION.md</code>. Every verdict shows how far each signal pushed it.
        </li>
        <li>
          <b>No temperature control for the LLM.</b> Current Claude models don&apos;t accept a sampling temperature, so the
          “intensity” setting is expressed in the prompt. The perturbation engine&apos;s aggressiveness dial plays the
          temperature role for the non-LLM method.
        </li>
        <li>
          <b>Word rarity is shown but not scored.</b> Under a spoken-English frequency list, polished AI prose actually uses
          rarer words than casual human writing, the opposite of what perplexity measures. It is a good example of a
          measurable signal that is not a valid one.
        </li>
      </ul>

      <h2>Where to change things</h2>
      <ul>
        <li><code>src/lib/tells.ts</code>: the lexical-tell blacklist and its replacements.</li>
        <li><code>src/lib/detector.ts</code>, <code>src/lib/detector-model.ts</code>, <code>src/lib/style.ts</code>: signals, learned weights, threshold.</li>
        <li><code>src/app/api/judge/route.ts</code>: the LLM judge prompt.</li>
        <li><code>src/lib/perturb.ts</code> and <code>src/lib/synonyms.ts</code>: the perturbation engine.</li>
        <li><code>src/app/api/rewrite/route.ts</code>: the LLM prompt, personas and model.</li>
        <li><code>src/lib/samples.ts</code>: the sample texts.</li>
      </ul>

      <h2>Credits</h2>
      <p className="text-sm text-ink-2">
        Word frequencies: SUBTLEX-US via the <code>subtlex-word-frequencies</code> package (ISC licence). Models: DistilGPT-2
        and all-MiniLM-L6-v2 (Xenova ONNX ports), roberta-base-openai-detector (onnx-community port), run with Transformers.js.
      </p>
    </article>
  );
}
