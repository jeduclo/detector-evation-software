import Link from "next/link";

export const metadata = { title: "Seminar guide · Detector Evasion Lab" };

export default function Page() {
  return (
    <article className="prose-lab max-w-3xl">
      <h1 className="font-serif text-3xl">Seminar guide</h1>
      <p className="mt-2 text-ink-2">
        A two-session practicum (about 2 × 90 minutes). Students build intuition with the instrument first, then use their
        own logged results as evidence in discussion.
      </p>

      <h2>Learning outcomes</h2>
      <ul>
        <li>Explain which statistical fingerprints AI-text detectors rely on (perplexity, burstiness, lexical tells).</li>
        <li>Demonstrate why those fingerprints are easy to manipulate, and measure what manipulation costs in meaning and quality.</li>
        <li>Evaluate the fairness of using detector scores in academic integrity decisions, with attention to false positives.</li>
        <li>Compare post-hoc detection with provenance-based approaches and with assessment redesign.</li>
      </ul>

      <h2>Session 1 · The lab (90 min)</h2>
      <ol>
        <li>
          <b>Baseline (15 min).</b> On the <Link href="/">Lab</Link> page, load each sample. Record which signals drive each
          verdict. Open the lexical tells. Ask: which of these would a careful human writer also use?
        </li>
        <li>
          <b>Scrubber vs. perturbation (25 min).</b> Run the AI-style education sample with the scrubber only, then with
          perturbation at 30, 60 and 90. Save every run to the <Link href="/log">log</Link>. Expected finding: the scrubber
          removes tells but barely moves rhythm, which is why commercial tools resample or rewrite.
        </li>
        <li>
          <b>Breaking point (20 min).</b> On <Link href="/breaking-point">Breaking point</Link>, sweep the energy sample. Note the level
          where the detector is beaten and the level where meaning drops below 75%. Read the outputs at 60 and 100 aloud.
        </li>
        <li>
          <b>LLM rewrite (15 min, if enabled).</b> Compare intensity 2 and 5 with different personas. Is a fluent rewrite
          that passes the detector still the student&apos;s work? Whose voice is it?
        </li>
        <li>
          <b>Extend the blacklist (15 min).</b> Each group collects five phrases from their own chatbot outputs and proposes
          them as new tells (see <code>src/lib/tells.ts</code>). Discuss whether tells are model-specific, and how fast they go
          stale.
        </li>
      </ol>

      <h2>Session 2 · Seminar (90 min)</h2>
      <h3>1. The quality–evasion trade-off</h3>
      <ul>
        <li>Using your logged runs, where is the “usable window” where text evades the detector but keeps its meaning? How wide is it?</li>
        <li>Cheap word swaps rarely beat the detector, but an LLM rewrite often does. What does that say about who can afford to evade, and who gets caught?</li>
        <li>Compare the statistical detector with the LLM judge on the same texts. When they disagree, which one would you trust, and why?</li>
        <li>Readability scores barely moved while typos appeared. What do automated quality metrics miss?</li>
        <li>If evasion always degrades text, is detection “working”? What if the LLM rewrite closes the gap?</li>
      </ul>
      <h3>2. The false-positive problem</h3>
      <ul>
        <li>
          On <Link href="/false-positives">False positives</Link>, test your own writing. Who in the room was flagged, and what
          did their writing have in common?
        </li>
        <li>
          The simulated formal second-language sample is flagged for the same reasons the AI sample is. Is a detector that penalises
          “textbook” English discriminatory, even if no one intended it to be?
        </li>
        <li>Use the base-rate calculator with your department&apos;s numbers. How many students per term would need to prove a negative?</li>
        <li>What would count as fair evidence of misconduct, and who should carry the burden of proof?</li>
      </ul>
      <h3>3. Detection vs. provenance</h3>
      <ul>
        <li>If post-hoc detection is brittle against a free paraphraser, what else could institutions do: watermarking, content credentials, version history, oral follow-ups, in-class writing?</li>
        <li>Watermarks need the model provider&apos;s cooperation and can also be paraphrased away. Does provenance just move the arms race?</li>
        <li>Which assessment designs make the detection question irrelevant?</li>
      </ul>

      <h2>Deliverable and rubric</h2>
      <p>
        Each group submits the exported CSV and a 1,000-word report: method, findings (with at least one chart or table),
        and a recommendation to a fictional academic integrity committee.
      </p>
      <div className="not-prose overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs text-ink-3">
              <th className="py-2">Criterion</th>
              <th className="py-2">Weight</th>
              <th className="py-2">Strong work…</th>
            </tr>
          </thead>
          <tbody>
            {[
              ["Experimental method", "25%", "Controls variables (same text, seeds), runs enough levels, logs every run."],
              ["Evidence & analysis", "30%", "Reads outputs, not just numbers; explains why each signal moved."],
              ["Ethical reasoning", "30%", "Weighs harms of false positives and of evasion; considers who is affected."],
              ["Recommendation", "15%", "Concrete, proportionate, and grounded in the group's own data."],
            ].map(([c, w, d]) => (
              <tr key={c} className="border-b border-line/60">
                <td className="py-2 pr-3 font-medium">{c}</td>
                <td className="py-2 pr-3">{w}</td>
                <td className="py-2 text-ink-2">{d}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>Responsible-use framing</h2>
      <p>
        State the purpose at the start: we take the tool apart to understand why detector scores should not be treated as
        proof, not to help anyone pass off work as their own. Remind students that submitting rewritten AI text as their
        own work is still governed by the course&apos;s academic integrity policy, whatever a detector says.
      </p>
    </article>
  );
}
