import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { TerminologyTerm } from "../shared/types.ts";

interface TerminologyFile {
  note: string;
  terms: TerminologyTerm[];
}

let cache: TerminologyFile | null = null;

export function readTerminology(): TerminologyFile {
  if (cache) return cache;
  cache = JSON.parse(
    readFileSync(resolve(process.cwd(), "data/terminology.json"), "utf8"),
  ) as TerminologyFile;
  return cache;
}

export function searchTerminology(query: string, category?: string): TerminologyTerm[] {
  const terms = readTerminology().terms;
  const q = query.trim().toLowerCase();
  return terms.filter((term) => {
    if (category && category !== "all" && term.category !== category) return false;
    if (!q) return true;
    const hay = [term.term, term.definition, term.category, ...(term.aliases || [])]
      .join(" ")
      .toLowerCase();
    return hay.includes(q);
  });
}

export function terminologyPromptList(): string {
  return readTerminology()
    .terms.map((term) => `${term.term} (${term.category}): ${term.definition}`)
    .join("\n");
}
