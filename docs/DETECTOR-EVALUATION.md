# How well does the lab's detector work?

The detector is a teaching instrument, not a product. These numbers are here so
that instructors know what it can and cannot do, and so that students can
discuss them.

## Test data

- **M4 benchmark** (Wang et al., 2024, github.com/mbzuai-nlp/M4): paired human
  and ChatGPT (2023) texts on the same prompts, from arXiv abstracts, Reddit
  answers and Wikipedia. 480 texts of 150–600 words, split in half: 240 to train
  the detector's weights ("dev"), 240 held out for testing.
- **Current-model outputs**: 13 texts written by a current chat model (Claude)
  for typical student and everyday prompts (essay, reflection, cover letter,
  email, methods section, product copy, explainer…), plus the AI text your
  colleague tried. Held out: not used for training. Small and from one model
  family, so treat these numbers as indicative only.
- No real student writing was available for testing. The "human-style"
  samples in the app are simulations.

## Results (threshold 50%, statistical signals only)

| Test set | Version 1 (burstiness + stock phrases) | Version 2 (current) |
|---|---|---|
| ChatGPT texts flagged (M4 held-out, n=120) | 53% | **84%** |
| Human texts wrongly flagged (M4 held-out, n=120) | 3% | 6% |
| Ranking quality (AUC, M4 held-out) | 0.94 | 0.96 |
| Current-model texts flagged (n=13) | 0 of 13 | **9 of 13** |
| Your colleague's AI text | 6% (passed as human) | 91% (flagged) |

By source (M4 held-out, version 2): arXiv 90% caught / 10% false positives,
Reddit 85% / 5%, Wikipedia 78% / 3%.

## What changed

1. **More signals**, all explainable counts: share of "safe"-length sentences,
   chat-model vocabulary (words that surged after ChatGPT), lists of three,
   em-dashes, concrete specifics (numbers, dates, citations), formulaic
   sentence openers and hedging, on top of burstiness and stock phrases.
2. **Learned weights**: a logistic regression trained on the 240 dev texts
   decides how much each signal counts (`src/lib/detector-model.ts`). Two
   weights are set by hand and labelled as such in the app: em-dashes (the 2023
   training texts predate current models' em-dash habit) and chatbot leftovers
   such as "[Optional: …]" placeholders.
3. **Per-signal explanations**: the verdict shows how far each signal pushed
   towards "AI" or "human", so students can see and argue with the reasoning.
4. **Optional second opinions**: in-browser perplexity (DistilGPT-2) now has a
   one-click "Turn on" button on every verdict, and an LLM judge (via the API
   key) gives its own probability with quoted evidence.

## Biostatistics (version 2.1)

Asked: does it work on biostatistics? Tested on three sets, none used for
training:

| Biostatistics test set | Result |
|---|---|
| Current-model AI texts (methods, results, discussion, SAP excerpt, lecture notes, explainers, abstract, student summary; n=10) | **7 of 10 flagged** |
| Real human statistics prose: R package vignettes written before 2022 (`survival` by T. Therneau, `pwr`; 55 passages of 220+ words) | **2 of 55 wrongly flagged (4%)** |
| Short arXiv abstracts from statistics-related categories, human vs ChatGPT (22 pairs; many are physics) | 95% of AI flagged, but **36% of human abstracts wrongly flagged** |

What this means for a biostatistics course:

- **Explanatory and teaching prose works well**: lecture notes, explainers and
  discussion paragraphs written by AI were all caught.
- **Methods and results sections are the blind spot.** The 3 misses were an
  RCT statistical-methods section (0%), a cohort results paragraph (39%) and a
  student chapter summary (17%). These genres are formulaic for humans too, so
  style statistics have little to go on. Treat a low score on a methods or
  results section as "no evidence either way", not as "human".
- **Short formal abstracts are risky**: a third of real human abstracts were
  flagged. Do not use the score on a single abstract.
- Real lecture-quality human prose (the vignettes) was rarely flagged.

One change was made for this domain: numbers that are statistical reporting
(p-values, confidence intervals, percentages, effect sizes such as "HR 1.38")
no longer count as "concrete specifics", because both humans and models must
write them. Before this, a results paragraph full of CIs looked strongly
human. Validated on separate dev texts (MatchIt and lme4 vignettes and 4 AI
texts) and then checked once on the test sets above. Effect: modest (the cohort
results paragraph went from 16% to 39%; general benchmark unchanged at 84%
caught / 6% false positives). The detector was not tuned further on these
texts, to avoid overfitting a handful of examples.

Sample texts for this domain (three AI-written, two simulated human-style) are
in the lab's sample menu, and the rewriter has a "Biostatistician" persona.

## Known limits (good seminar material)

- 4 of the 13 current-model texts still pass: a cover letter, an email, a
  methods section and a product description. These genres are formulaic for
  humans too, which is exactly why detectors struggle with them.
- Your colleague's text scores 45% without its "[Optional: …]" placeholder:
  careful academic prose with citations looks human to these statistics.
- 10% of human arXiv abstracts are wrongly flagged: formal academic writing is
  where false positives concentrate.
- The simulated formal second-language essay is still flagged (99%).
- Perplexity and the LLM judge could not be evaluated where the app was built
  (no model downloads or API key there). The perplexity scale (15 = very
  predictable, 80 = human-like) is a reasonable prior, not a fitted one.
- The local perturbation engine now rarely beats the detector: cheap word
  swaps no longer fool it, while the LLM rewrite is the realistic evasion
  route. Both are worth comparing in class.
