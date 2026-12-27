export type Token = { kind: "comment" | "string" | "keyword" | "number" | "plain"; text: string };

const KEYWORDS = new Set(
  // Java, JavaScript and TypeScript. "in" and "of" are left out, because they are also Dutch words and functions.
  `abstract as async await boolean break byte case catch char class const continue default delete do double else enum
  export extends final finally float for from function if implements import instanceof int interface let long new null
  package permits private protected public readonly record return sealed short static super switch synchronized this
  throw throws true false try type typeof undefined var void volatile while yield
  ADD ALTER ANALYZE AND AS ASC BEGIN BY CASE COMMIT CREATE DELETE DESC DISTINCT ELSE END EXISTS EXPLAIN FOR FROM GROUP
  HAVING IN INDEX INNER INSERT INTO IS JOIN LEFT LIMIT NOT NULL ON OR ORDER OVER PARTITION ROLLBACK SELECT SET TABLE
  THEN UNION UNIQUE UPDATE VALUES WHEN WHERE WITH`.split(/\s+/),
);

// The order matters: a quote inside a comment does not start a string, and the other way around.
const PARTS = new RegExp(
  [
    String.raw`(?<comment>/\*[\s\S]*?\*/|(?<!:)//[^\n]*|(?<![^\s])--\s[^\n]*)`,
    String.raw`(?<string>"""[\s\S]*?"""|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\`[^\`]*\`)`,
    String.raw`(?<word>@?[A-Za-z_$][\w$]*)`,
    String.raw`(?<number>\d[\w.]*)`,
  ].join("|"),
  "g",
);

/** Colours short examples in several languages without knowing which one it is. Not a parser, and that is enough here. */
export function tokenize(code: string): Token[] {
  const tokens: Token[] = [];
  const add = (kind: Token["kind"], text: string) => {
    const last = tokens.at(-1);
    if (kind === "plain" && last?.kind === "plain") last.text += text;
    else if (text) tokens.push({ kind, text });
  };

  let end = 0;
  for (const match of code.matchAll(PARTS)) {
    add("plain", code.slice(end, match.index));
    add(kindOf(match.groups!), match[0]);
    end = match.index + match[0].length;
  }
  add("plain", code.slice(end));
  return tokens;
}

function kindOf({ comment, string, word, number }: Record<string, string | undefined>): Token["kind"] {
  if (comment) return "comment";
  if (string) return "string";
  if (number) return "number";
  return word && (word.startsWith("@") || KEYWORDS.has(word)) ? "keyword" : "plain";
}
