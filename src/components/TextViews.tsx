import { wordDiff } from "@/lib/diff";
import { findTells } from "@/lib/tells";

export function TextWithTells({ text }: { text: string }) {
  const tells = findTells(text);
  const parts: React.ReactNode[] = [];
  let i = 0;
  tells.forEach((t, k) => {
    if (t.index > i) parts.push(text.slice(i, t.index));
    parts.push(
      <mark key={k} className="rounded bg-warn-soft px-0.5 text-ink underline decoration-warn decoration-2" title="Lexical tell">
        {text.slice(t.index, t.index + t.length)}
      </mark>,
    );
    i = t.index + t.length;
  });
  parts.push(text.slice(i));
  return <div className="whitespace-pre-wrap font-serif text-[15px] leading-relaxed">{parts}</div>;
}

export function DiffView({ a, b }: { a: string; b: string }) {
  const parts = wordDiff(a, b);
  return (
    <div className="whitespace-pre-wrap font-serif text-[15px] leading-relaxed">
      {parts.map((p, k) =>
        p.type === "same" ? (
          <span key={k}>{p.text}</span>
        ) : p.type === "removed" ? (
          <del key={k} className="rounded bg-bad-soft text-bad decoration-bad/60">
            {p.text}
          </del>
        ) : (
          <ins key={k} className="rounded bg-good-soft text-good no-underline">
            {p.text}
          </ins>
        ),
      )}
    </div>
  );
}
