import { useEffect, useState } from "react";
import { api } from "../api";
import type { TerminologyTerm } from "../../shared/types";

export default function LibraryPage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [categories, setCategories] = useState<string[]>([]);
  const [terms, setTerms] = useState<TerminologyTerm[]>([]);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams({ q: query, category });
    api<{ note: string; categories: string[]; terms: TerminologyTerm[] }>(`/api/terminology?${params}`)
      .then((data) => {
        setNote(data.note);
        setCategories(data.categories);
        setTerms(data.terms);
        setError("");
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load the library."));
  }, [query, category]);

  return (
    <div className="stack">
      <section className="hero">
        <h1>Fashion terminology</h1>
        <p className="muted">{note}</p>
        <div className="grid two" style={{ marginTop: 12 }}>
          <label>
            Search
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="raglan, bias cut, EUC…"
            />
          </label>
          <label>
            Category
            <select value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="all">all</option>
              {categories.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>
      {error && <p className="banner error">{error}</p>}
      <section className="panel">
        <p className="muted">{terms.length} terms</p>
        {terms.map((term) => (
          <article className="term" key={term.id}>
            <div className="row">
              <strong>{term.term}</strong>
              <span className="badge estimate">{term.category}</span>
            </div>
            <p>{term.definition}</p>
            {term.aliases?.length ? <p className="muted">Also: {term.aliases.join(", ")}</p> : null}
          </article>
        ))}
      </section>
    </div>
  );
}
