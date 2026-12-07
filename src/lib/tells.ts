// "Lexical tells": phrases that are over-represented in chat-model output.
// Each entry is used twice: the detector counts it, and the scrubber (Module 2)
// replaces it with a plainer equivalent. Students are expected to extend this list.

export interface Tell {
  pattern: string; // regex source, matched case-insensitively on word boundaries
  replacement: string; // what the scrubber swaps in ("" deletes it)
  note?: string;
}

export const TELLS: Tell[] = [
  { pattern: "delves into", replacement: "looks at" },
  { pattern: "delved into", replacement: "looked at" },
  { pattern: "delve into", replacement: "look at" },
  { pattern: "delving into", replacement: "looking at" },
  { pattern: "it is (?:important|crucial|essential|worth) (?:to note|noting) that", replacement: "" },
  { pattern: "it(?:'s| is) worth noting that", replacement: "" },
  { pattern: "in conclusion,", replacement: "So," },
  { pattern: "in summary,", replacement: "In short," },
  { pattern: "furthermore,", replacement: "Also," },
  { pattern: "moreover,", replacement: "Plus," },
  { pattern: "additionally,", replacement: "And" },
  { pattern: "consequently,", replacement: "So" },
  { pattern: "nevertheless,", replacement: "Still," },
  { pattern: "ultimately,", replacement: "In the end," },
  { pattern: "plays a (?:crucial|pivotal|vital|key|significant) role in", replacement: "matters a lot for" },
  { pattern: "play a (?:crucial|pivotal|vital|key|significant) role in", replacement: "matter a lot for" },
  { pattern: "a testament to", replacement: "proof of" },
  { pattern: "navigating the complexities of", replacement: "dealing with" },
  { pattern: "navigates the complexities of", replacement: "deals with" },
  { pattern: "navigate the complexities of", replacement: "deal with" },
  { pattern: "in today's (?:fast-paced|rapidly evolving|digital|modern) (?:world|landscape|age|era)", replacement: "today" },
  { pattern: "in the (?:ever-evolving|rapidly evolving|ever-changing) (?:landscape|world|field) of", replacement: "in" },
  { pattern: "the (?:ever-evolving|evolving|broader|digital) landscape", replacement: "the changing nature" },
  { pattern: "a rich tapestry of", replacement: "a mix of" },
  { pattern: "tapestry", replacement: "mix" },
  { pattern: "fostering", replacement: "building" },
  { pattern: "fostered", replacement: "built" },
  { pattern: "fosters", replacement: "builds" },
  { pattern: "foster", replacement: "build" },
  { pattern: "utilizing", replacement: "using" },
  { pattern: "utilized", replacement: "used" },
  { pattern: "utilizes", replacement: "uses" },
  { pattern: "utilize", replacement: "use" },
  { pattern: "leveraging", replacement: "using" },
  { pattern: "leveraged", replacement: "used" },
  { pattern: "leverages", replacement: "uses" },
  { pattern: "leverage", replacement: "use" },
  { pattern: "harness(?:es|ed|ing)? the power of", replacement: "use" },
  { pattern: "unlock(?:s|ed|ing)? the (?:full )?potential of", replacement: "get the most from" },
  { pattern: "seamless(?:ly)?", replacement: "smooth" },
  { pattern: "robust", replacement: "strong" },
  { pattern: "pivotal", replacement: "key" },
  { pattern: "paramount", replacement: "very important" },
  { pattern: "multifaceted", replacement: "complex" },
  { pattern: "holistic", replacement: "whole" },
  { pattern: "nuanced", replacement: "subtle" },
  { pattern: "intricate", replacement: "complicated" },
  { pattern: "underscores", replacement: "shows" },
  { pattern: "underscored", replacement: "showed" },
  { pattern: "underscore", replacement: "show" },
  { pattern: "showcasing", replacement: "showing" },
  { pattern: "showcased", replacement: "showed" },
  { pattern: "showcases", replacement: "shows" },
  { pattern: "showcase", replacement: "show" },
  { pattern: "embarks on", replacement: "starts" },
  { pattern: "embarked on", replacement: "started" },
  { pattern: "embark on", replacement: "start" },
  { pattern: "a myriad of", replacement: "many" },
  { pattern: "myriad", replacement: "many" },
  { pattern: "plethora of", replacement: "lot of" },
  { pattern: "realm of", replacement: "area of" },
  { pattern: "(?:crucial|vital) (?:to|for)", replacement: "important for" },
  { pattern: "not only (\\w+) but also", replacement: "$1 and also" },
  { pattern: "when it comes to", replacement: "with" },
  { pattern: "it is essential to", replacement: "we need to" },
  { pattern: "serves as a", replacement: "is a" },
  { pattern: "stands as a", replacement: "is a" },
  { pattern: "a wide (?:range|array|variety) of", replacement: "many" },
  { pattern: "in order to", replacement: "to" },
  { pattern: "(?:overall|all in all), it is clear that", replacement: "Clearly," },
  { pattern: "whether you're", replacement: "if you're" },
  { pattern: "in short,", replacement: "So," },
  { pattern: "in essence,", replacement: "Basically," },
  { pattern: "that said,", replacement: "Still," },
  { pattern: "here's the thing:?", replacement: "" },
  { pattern: "the good news\\?", replacement: "Luckily," },
  { pattern: "(?:let's|let us) dive in(?:to)?", replacement: "let's look at" },
  { pattern: "dive into", replacement: "look at" },
  { pattern: "a deep dive into", replacement: "a close look at" },
  { pattern: "game[- ]changer", replacement: "big change" },
  { pattern: "key takeaways?", replacement: "main point" },
  { pattern: "it's not just about", replacement: "it's about more than" },
  { pattern: "think of it as", replacement: "it's like" },
  { pattern: "feel free to", replacement: "you can" },
  { pattern: "i hope this (?:email|message) finds you well\\.?", replacement: "", note: "chatbot artifact" },
  { pattern: "(?:elevate|elevates|elevating) your", replacement: "improve your" },
  { pattern: "(?:unleash|unlock)(?:s|ed|ing)? your", replacement: "use your" },
  { pattern: "(?:in today's world|in the modern world|in this day and age)", replacement: "today" },
  { pattern: "deserves? careful (?:attention|consideration)", replacement: "matters" },
  { pattern: "requires? careful (?:attention|consideration|planning)", replacement: "takes planning" },
  { pattern: "a (?:wide|broad|diverse) range of", replacement: "many" },
  { pattern: "(?:serves|serve) as a (?:reminder|testament)", replacement: "reminds us" },
  { pattern: "\\[(?:optional|insert|add|your|name|company|date|placeholder|include)[^\\]]{0,120}\\]", replacement: "", note: "template placeholder left in by the chatbot" },
  { pattern: "as an ai(?: language model)?,?", replacement: "", note: "chatbot artifact" },
  { pattern: "i hope this helps!?", replacement: "", note: "chatbot artifact" },
  { pattern: "certainly!|absolutely!|great question!", replacement: "", note: "chatbot artifact" },
];

const compiled = TELLS.map((t) => ({
  ...t,
  re: new RegExp(`${t.pattern.startsWith("\\[") ? "" : "\\b"}${t.pattern}(?=\\W|$)`, "gi"),
}));

export interface TellMatch {
  phrase: string;
  index: number;
  length: number;
  artifact: boolean; // chatbot leftover or template placeholder: near-certain evidence
}

export function findTells(input: string): TellMatch[] {
  const text = input.replace(/[’‘]/g, "'"); // same length, so indices still line up
  const found: TellMatch[] = [];
  for (const t of compiled) {
    t.re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = t.re.exec(text))) {
      // Skip a match that sits inside a longer one already found.
      if (!found.some((f) => m!.index >= f.index && m!.index < f.index + f.length)) {
        found.push({
          phrase: input.slice(m.index, m.index + m[0].length),
          index: m.index,
          length: m[0].length,
          artifact: /artifact|placeholder/.test(t.note ?? ""),
        });
      }
    }
  }
  return found.sort((a, b) => a.index - b.index);
}

export function compiledTells() {
  return compiled;
}
