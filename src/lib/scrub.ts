import { compiledTells } from "./tells";
import { matchCase } from "./text";

// Module 2: rule-based scrubbing. Deterministic: same input, same output.

export interface ScrubResult {
  text: string;
  replacements: { from: string; to: string }[];
}

export function ruleBasedScrub(input: string): ScrubResult {
  const replacements: { from: string; to: string }[] = [];
  let text = input;

  // 1. Chatbot artifacts on their own line ("Sure! Here's ...:")
  text = text.replace(/^(?:sure|certainly|absolutely|of course)[!,.][^\n]*:\s*$/gim, (m) => {
    replacements.push({ from: m.trim(), to: "" });
    return "";
  });

  // 2. Lexical tells -> plainer equivalents, keeping capitalisation
  for (const t of compiledTells()) {
    t.re.lastIndex = 0;
    text = text.replace(t.re, (match, ...groups) => {
      let rep = t.replacement.replace(/\$(\d)/g, (_, i) => String(groups[Number(i) - 1] ?? ""));
      if (rep) rep = matchCase(match, rep);
      replacements.push({ from: match, to: rep });
      return rep;
    });
  }

  // 3. Typography: curly quotes, em-dashes, markdown emphasis, bullet glyphs
  text = text
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/\s*—\s*/g, " - ")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/^\s*[•●▪]\s*/gm, "- ");

  // 4. Tidy up after deletions: double spaces, space before punctuation,
  //    lower-case sentence starts, stray leading commas.
  text = text
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\s+([,.;:!?])/g, "$1")
    .replace(/(^|[.!?]\s+),?\s*([a-z])/g, (_, p, c) => p + c.toUpperCase())
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return { text, replacements };
}
