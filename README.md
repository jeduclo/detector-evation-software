# Detector Evasion Lab

A classroom instrument for an AI-ethics course. Students measure the statistical
fingerprints AI-text detectors rely on, run text through the same tricks
"humanizer" tools use, and see what evasion costs in meaning, readability and
fairness.

Built with Next.js (App Router, TypeScript) and Tailwind. Deploys to Vercel from
a GitHub repository. **Windows setup and deployment: see
[docs/DEPLOY-WINDOWS.md](docs/DEPLOY-WINDOWS.md).**

## What's in it

| Page | What students do |
|---|---|
| **Lab** | Paste, pick or upload a text (.txt, .docx, .pdf, up to a page or two), see the detector verdict with every signal's contribution (plus an optional LLM-judge second opinion), run scrubber → perturbation or LLM rewrite, compare before/after verdicts, meaning kept, readability, a word-level diff, and every metric side by side. Save runs to the log. |
| **Breaking point** | Sweep aggressiveness 0→100 and chart detector score against meaning and readability. Finds the "usable window" (if any). |
| **False positives** | Test their own human writing; see human samples (formal, second-language, lab report) misflagged; base-rate calculator for wrongful flags per term. |
| **Experiment log** | Trade-off scatter of all saved runs, editable notes, CSV export for hand-in. Stored in the browser only. |
| **Seminar guide** | Two-session plan, the three discussion blocks (quality–evasion, false positives, detection vs. provenance), deliverable and rubric. |
| **How it works** | Maps the original Python plan to this app and explains the trade-offs. |

## How the Python plan was adapted

The whole app is JavaScript/TypeScript: there is no Python anywhere, and
nothing to install beyond Node.js.

Python ML (PyTorch, transformers) can't run inside Vercel serverless functions,
so the lab runs in three tiers:

1. **Always on, zero setup:** burstiness, lexical tells, readability, lexical
   diversity, word rarity, the rule-based scrubber and a seeded perturbation
   engine, all in TypeScript in the browser.
2. **Optional in-browser models** (one click, run on the student's machine via
   Transformers.js, no server, no cost): DistilGPT-2 perplexity, MiniLM semantic
   similarity, and the RoBERTa OpenAI detector.
3. **Optional LLM rewrite:** a serverless route calls the Claude API when
   `ANTHROPIC_API_KEY` is set. Protect it with `LAB_ACCESS_CODE`.

## Run locally

```powershell
npm install
copy .env.example .env.local   # optional: add your API key
npm run dev
```

Open http://localhost:3000.

## Detector accuracy

On held-out benchmark texts the detector catches 84% of ChatGPT texts with 6%
false positives. Details and limits: [docs/DETECTOR-EVALUATION.md](docs/DETECTOR-EVALUATION.md).

## Customise

- `src/lib/tells.ts`: lexical-tell blacklist and scrubber replacements
- `src/lib/detector.ts`: signal weights and threshold
- `src/lib/perturb.ts`, `src/lib/synonyms.ts`: perturbation engine
- `src/app/api/rewrite/route.ts`: LLM prompt, personas, model
- `src/lib/samples.ts`: sample texts
- `src/lib/extract.ts`: file upload (pdf.js for PDF, mammoth for .docx), all in the browser

## Credits

Word frequencies from SUBTLEX-US via `subtlex-word-frequencies` (ISC). Models:
Xenova/distilgpt2, Xenova/all-MiniLM-L6-v2, onnx-community/roberta-base-openai-detector-ONNX,
run with Transformers.js.
