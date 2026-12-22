// printer-jam-excuse-line
// One line, spoken by the printer itself, defending yet another jam.
// Structure, in order:
//   1. confession - I jammed, and on a specific page
//   2. petty grievance - the page arrived crooked and smug
//   3. punchline - the real complaint is about the human's lid-slapping
// The program validates the line, writes entry.txt into
// MAKEFUN_OUTPUT_DIR, reads it back, and prints the same line.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const LINE: string =
  "I jammed on page three because it slid in crooked and smug, and frankly I am tired of doing flawless work for a man who slaps my lid like a drum.";

const MAX_LENGTH = 160;
const MIN_LENGTH = 60;

function fail(reason: string): never {
  throw new Error(`printer-jam-excuse-line validation failed: ${reason}`);
}

function countOccurrences(haystack: string, needle: string): number {
  let count = 0;
  let index = haystack.indexOf(needle);
  while (index !== -1) {
    count += 1;
    index = haystack.indexOf(needle, index + needle.length);
  }
  return count;
}

function validate(line: string): void {
  // Bounty length budget.
  if (line.length > MAX_LENGTH) fail(`too long: ${line.length} > ${MAX_LENGTH}`);
  if (line.length < MIN_LENGTH) fail(`too short for a grievance: ${line.length}`);

  // One single line, clean edges, single spaces.
  if (line.includes("\n") || line.includes("\r")) fail("contains a newline");
  if (line !== line.trim()) fail("has leading or trailing whitespace");
  if (line.includes("  ")) fail("contains a double space");

  // Plain printable ASCII only.
  for (const ch of line) {
    const code = ch.codePointAt(0) ?? 0;
    if (code < 0x20 || code > 0x7e) fail(`non-ASCII character: ${JSON.stringify(ch)}`);
  }

  // No title, no quotation marks wrapping the line.
  if (line.startsWith('"') || line.startsWith("'")) fail("starts with a quote");
  if (line.endsWith('"') || line.endsWith("'")) fail("ends with a quote");
  if (line.includes('"')) fail("contains a double quote");
  if (/^[A-Z][A-Z ]+:/.test(line)) fail("looks like it has a title prefix");

  // Sentence shape: one terminal mark, at the very end.
  if (!/[.!?]$/.test(line)) fail("must end with . ! or ?");
  const terminalMarks = (line.match(/[.!?]/g) ?? []).length;
  if (terminalMarks !== 1) fail(`expected 1 terminal mark, found ${terminalMarks}`);

  const lower = line.toLowerCase();

  // First person, and unmistakably the printer talking.
  if (!line.startsWith("I ")) fail("the printer must speak for itself");
  for (const word of ["jammed", "page", "lid"]) {
    if (!lower.includes(word)) fail(`missing printer topic word: ${word}`);
  }
  if (!lower.includes("my lid")) fail("the lid must be the printer's own");

  // Beat order: confession, then the page's attitude, then the human.
  const confessionAt = lower.indexOf("jammed");
  const grievanceAt = lower.indexOf("crooked and smug");
  const punchlineAt = lower.indexOf("slaps my lid like a drum");
  if (confessionAt === -1 || grievanceAt === -1 || punchlineAt === -1) {
    fail("a joke beat is missing");
  }
  if (!(confessionAt < grievanceAt && grievanceAt < punchlineAt)) {
    fail("joke beats are out of order");
  }
  // Punchline strictly in the second half.
  if (punchlineAt < line.length / 2) fail("punchline lands too early");

  // Petty specificity: a numbered page, not a vague "some paper".
  if (!/page (one|two|three|four|five|six|seven|eight|nine|ten)\b/.test(lower)) {
    fail("the jammed page must be specifically numbered");
  }

  // Punctuation pacing: exactly one comma, no semicolons or ellipses.
  if (countOccurrences(line, ",") !== 1) fail("expected exactly one comma");
  if (line.includes(";") || line.includes(":")) fail("semicolons/colons flatten the timing");
  if (line.includes("...")) fail("ellipsis trails off instead of landing");
  if (line.includes("!")) fail("the printer is petty, not shouting");

  // The defense only works if the printer also claims competence:
  // "flawless work" must survive any future edit, and the human being
  // blamed must be named as a person, not a vague "someone".
  if (!lower.includes("flawless work")) fail("the printer's pride beat is gone");
  if (!/\b(man|woman|human|guy)\b/.test(lower)) fail("no specific human to blame");

  // The drum simile is the closing image; keep it last.
  if (!lower.endsWith("like a drum.")) fail("must land on the drum simile");
  if (countOccurrences(lower, " my lid ") !== 1) fail("my lid should appear exactly once");

  // No word repeated back to back.
  const words = lower.replace(/[^a-z ]/g, "").split(" ");
  for (let i = 1; i < words.length; i += 1) {
    if (words[i] !== "" && words[i] === words[i - 1]) {
      fail(`repeated word: ${words[i]}`);
    }
  }
}

function main(): void {
  validate(LINE);

  const outDir = process.env.MAKEFUN_OUTPUT_DIR;
  if (!outDir) fail("MAKEFUN_OUTPUT_DIR is not set");
  mkdirSync(outDir, { recursive: true });

  const entryPath = join(outDir, "entry.txt");
  writeFileSync(entryPath, LINE + "\n", "utf8");

  const readBack = readFileSync(entryPath, "utf8");
  if (readBack !== LINE + "\n") fail("entry.txt read-back mismatch");
  validate(readBack.trimEnd());

  process.stdout.write(LINE + "\n");
}

main();
