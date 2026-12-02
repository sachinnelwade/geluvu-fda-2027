import { useEffect, useState } from "react";

type Story = {
  id: string;
  title: string;
  category: string;
  summary: string;
  examConnection: string;
  keyFacts: string[];
  sources: { title: string; url: string }[];
};
type Brief = { date: string; editorNote: string; items: Story[] };
export function CurrentAffairs({
  saved = [],
  onSave,
}: {
  saved?: string[];
  onSave?: (id: string) => void;
}) {
  const [packs, setPacks] = useState<{ date: string; path: string }[]>([]);
  const [edition, setEdition] = useState(""),
    [search, setSearch] = useState(""),
    [savedOnly, setSavedOnly] = useState(false);
  const [brief, setBrief] = useState<Brief | null>(null),
    [status, setStatus] = useState<"loading" | "empty" | "ready" | "error">(
      "loading",
    );
  const [expanded, setExpanded] = useState<string | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      try {
        const res = await fetch("/content/current-affairs/index.json", {
          signal: controller.signal,
          cache: "no-cache",
        });
        if (!res.ok) throw new Error("index");
        const index = await res.json();
        if (!Array.isArray(index.packs)) throw new Error("format");
        if (!index.packs.length) {
          setStatus("empty");
          return;
        }
        setPacks(index.packs);
        setEdition(index.packs[0].date);
      } catch (e) {
        if (!controller.signal.aborted) setStatus("error");
      }
    })();
    return () => controller.abort();
  }, []);
  useEffect(() => {
    if (!edition) return;
    const controller = new AbortController();
    setStatus("loading");
    (async () => {
      try {
        const path = packs.find((p) => p.date === edition)?.path;
        if (
          typeof path !== "string" ||
          !/^\/content\/current-affairs\/\d{4}-\d{2}-\d{2}\.json$/.test(path)
        )
          throw new Error("path");
        const data = await fetch(path, {
          signal: controller.signal,
          cache: "no-cache",
        });
        if (!data.ok) throw new Error("brief");
        const b = await data.json();
        if (!Array.isArray(b.items) || typeof b.date !== "string")
          throw new Error("format");
        setBrief(b);
        setStatus("ready");
      } catch (e) {
        if (!controller.signal.aborted) setStatus("error");
      }
    })();
    return () => controller.abort();
  }, [edition, packs]);
  const stories =
    brief?.items.filter(
      (i) =>
        (!savedOnly || saved.includes("n:" + i.id)) &&
        `${i.title} ${i.category} ${i.summary}`
          .toLowerCase()
          .includes(search.toLowerCase()),
    ) || [];
  return (
    <section className="daily-brief" aria-labelledby="brief-title">
      <div className="brief-heading">
        <div>
          <p className="eyebrow">THE WORLD, WITH CONTEXT</p>
          <h2 id="brief-title">
            Keep your knowledge <em>current.</em>
          </h2>
        </div>
        <span className="brief-schedule">Daily · 09:00 IST</span>
      </div>
      {packs.length > 0 && (
        <div className="filter-bar brief-filters">
          <select
            aria-label="Current affairs edition"
            value={edition}
            onChange={(e) => {
              setEdition(e.target.value);
              setExpanded(null);
            }}
          >
            {packs.map((p) => (
              <option key={p.date} value={p.date}>
                {p.date}
              </option>
            ))}
          </select>
          <input
            aria-label="Search current affairs"
            placeholder="Find a development or topic…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {onSave && (
            <button
              className={`filter-button ${savedOnly ? "selected" : ""}`}
              aria-pressed={savedOnly}
              onClick={() => setSavedOnly((v) => !v)}
            >
              Saved only
            </button>
          )}
        </div>
      )}
      {status === "ready" && brief ? (
        <>
          <p className="brief-note">
            {brief.date} · Source-backed AI notes · not human-reviewed
          </p>
          {brief.items.length === 0 && (
            <p>No source-backed items were published for this edition.</p>
          )}
          <div className="brief-stories">
            {stories.map((item) => (
              <article key={item.id}>
                <button
                  className="brief-story-toggle"
                  aria-expanded={expanded === item.id}
                  onClick={() =>
                    setExpanded(expanded === item.id ? null : item.id)
                  }
                >
                  <span>{item.category}</span>
                  <strong>{item.title}</strong>
                  <span>{expanded === item.id ? "−" : "+"}</span>
                </button>
                {expanded === item.id && (
                  <div className="brief-story-body">
                    {onSave && (
                      <button
                        className="text-button brief-save"
                        onClick={() => onSave("n:" + item.id)}
                      >
                        {saved.includes("n:" + item.id)
                          ? "Remove saved brief"
                          : "Save this brief"}
                      </button>
                    )}
                    <p>{item.summary}</p>
                    <ul>
                      {item.keyFacts.map((f) => (
                        <li key={f}>{f}</li>
                      ))}
                    </ul>
                    <p>
                      <strong>Exam connection:</strong> {item.examConnection}
                    </p>
                    <div className="brief-sources">
                      {item.sources
                        .filter((s) => {
                          try {
                            return new URL(s.url).protocol === "https:";
                          } catch {
                            return false;
                          }
                        })
                        .map((s) => (
                          <a
                            key={s.url}
                            href={s.url}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {s.title}
                          </a>
                        ))}
                    </div>
                  </div>
                )}
              </article>
            ))}
          </div>
          {brief.items.length > 0 && !stories.length && (
            <p className="sub-copy">
              No items match this view. Change the search or saved filter.
            </p>
          )}
          {brief.editorNote && <p className="brief-note">{brief.editorNote}</p>}
        </>
      ) : (
        <div className="brief-empty">
          <span className="brief-orbit" aria-hidden="true">
            ◎
          </span>
          <div>
            <h3>
              {status === "loading"
                ? "Finding your latest brief…"
                : status === "error"
                  ? "The brief could not be loaded."
                  : "Your daily brief starts here."}
            </h3>
            <p>
              {status === "empty"
                ? "The first edition will appear after the cloud updater completes. Each note will include its source and an exam connection."
                : status === "error"
                  ? "Refresh to try again. Existing lessons and practice are still available."
                  : "Loading the latest available edition."}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
