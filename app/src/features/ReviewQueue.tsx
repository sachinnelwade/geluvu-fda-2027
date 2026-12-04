import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { AnswerKey, ReviewBank, ReviewQuestion } from "../lib/study";

type Filter = "todo" | "settled" | "flagged" | "all";

type Props = {
  bank: ReviewBank;
  keys: Record<string, AnswerKey>;
  onSettle: (
    id: string,
    answer: number | null,
    source: AnswerKey["source"],
  ) => void;
};

const FILTERS: [Filter, string][] = [
  ["todo", "Needs an answer"],
  ["settled", "Settled"],
  ["flagged", "Flagged"],
  ["all", "Everything"],
];

/** Download the settled keys so they can be committed to the repository.
 *
 * Browser storage is the only place these live otherwise, and losing them
 * means re-deciding hundreds of answers.
 */
function exportKeys(keys: Record<string, AnswerKey>) {
  const settled = Object.entries(keys).sort(([a], [b]) => a.localeCompare(b));
  const blob = new Blob(
    [
      JSON.stringify(
        {
          schemaVersion: 1,
          exportedAt: new Date().toISOString(),
          note: "Answer keys settled by hand. Not from the source papers.",
          keys: Object.fromEntries(settled),
        },
        null,
        2,
      ) + "\n",
    ],
    { type: "application/json" },
  );
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `geluvu-answer-keys-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function ReviewQueue({ bank, keys, onSettle }: Props) {
  const [filter, setFilter] = useState<Filter>("todo");
  const [paper, setPaper] = useState("all");
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const stemRef = useRef<HTMLHeadingElement>(null);

  const papers = useMemo(
    () => [...new Set(bank.questions.map((q) => q.paper))].sort(),
    [bank],
  );

  const queue = useMemo(() => {
    const match = (q: ReviewQuestion) => {
      const k = keys[q.id];
      if (paper !== "all" && q.paper !== paper) return false;
      if (filter === "all") return true;
      if (filter === "flagged") return k?.source === "flagged";
      if (filter === "settled") return !!k && k.source !== "flagged";
      return !k;
    };
    return bank.questions.filter(match);
  }, [bank, keys, filter, paper]);

  const totals = useMemo(() => {
    let settled = 0;
    let flagged = 0;
    for (const q of bank.questions) {
      const k = keys[q.id];
      if (!k) continue;
      if (k.source === "flagged") flagged++;
      else settled++;
    }
    return { settled, flagged, total: bank.questions.length };
  }, [bank, keys]);

  // The queue shrinks as questions are settled, so keep the cursor in range
  // instead of falling off the end mid-session.
  const position = queue.length ? Math.min(index, queue.length - 1) : 0;
  const question: ReviewQuestion | undefined = queue[position];

  useEffect(() => {
    setIndex(0);
  }, [filter, paper]);

  // Start from whatever is already known: a previous decision first, then the
  // model's proposal. Nothing is saved until the person confirms it.
  useEffect(() => {
    if (!question) return;
    const existing = keys[question.id];
    setPicked(
      existing && existing.answer !== null
        ? existing.answer
        : (question.proposal?.answerIndex ?? null),
    );
    stemRef.current?.focus();
  }, [question?.id]);

  const settle = useCallback(
    (answer: number | null, source: AnswerKey["source"]) => {
      if (!question) return;
      onSettle(question.id, answer, source);
      setIndex((i) => (filter === "todo" ? i : i + 1));
    },
    [question, onSettle, filter],
  );

  const confirm = useCallback(() => {
    if (picked === null || !question) return;
    // Accepting the model's option is a different act from choosing your own.
    const agreed = question.proposal?.answerIndex === picked;
    settle(picked, agreed ? "approved" : "manual");
  }, [picked, question, settle]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
      if (e.key >= "1" && e.key <= "4") {
        setPicked(Number(e.key) - 1);
        e.preventDefault();
      } else if (e.key === "Enter") {
        confirm();
        e.preventDefault();
      } else if (e.key.toLowerCase() === "f") {
        settle(null, "flagged");
        e.preventDefault();
      } else if (e.key === "ArrowRight") {
        setIndex((i) => Math.min(i + 1, queue.length - 1));
        e.preventDefault();
      } else if (e.key === "ArrowLeft") {
        setIndex((i) => Math.max(i - 1, 0));
        e.preventDefault();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [confirm, settle, queue.length]);

  const remaining = totals.total - totals.settled - totals.flagged;

  return (
    <section className="review-view">
      <p className="eyebrow">THE ANSWER KEY</p>
      <h2 className="section-title">
        These papers came without answers. You decide them.
      </h2>
      <p className="sub-copy">
        {bank.counts.awaitingProposal > 0
          ? `${bank.counts.withProposal} of ${totals.total} questions have a machine proposal. The rest are yours to key.`
          : `Every question has a machine proposal. None of them counts until you approve it.`}
      </p>

      <div className="review-tally">
        <span>
          <strong>{totals.settled}</strong> settled
        </span>
        <span>
          <strong>{remaining}</strong> to go
        </span>
        <span>
          <strong>{totals.flagged}</strong> flagged
        </span>
        <button
          className="check-button"
          onClick={() => exportKeys(keys)}
          disabled={!totals.settled && !totals.flagged}
        >
          Export keys
        </button>
      </div>
      <div className="quiz-progress">
        <span
          style={{
            width: `${totals.total ? ((totals.settled + totals.flagged) / totals.total) * 100 : 0}%`,
          }}
        />
      </div>

      <div className="review-filters">
        {FILTERS.map(([id, label]) => (
          <button
            key={id}
            className={`filter-button ${filter === id ? "selected" : ""}`}
            aria-pressed={filter === id}
            onClick={() => setFilter(id)}
          >
            {label}
          </button>
        ))}
        <label className="review-paper">
          <span>Paper</span>
          <select value={paper} onChange={(e) => setPaper(e.target.value)}>
            <option value="all">Every paper</option>
            {papers.map((p) => (
              <option key={p} value={p}>
                {p.replace(/_/g, " ")}
              </option>
            ))}
          </select>
        </label>
      </div>

      {!question ? (
        <div className="empty-view">
          <p>
            {filter === "todo"
              ? "Nothing left to key in this selection."
              : "No questions match this selection."}
          </p>
        </div>
      ) : (
        <div className="review-card">
          <p className="sub-copy">
            {question.paper.replace(/_/g, " ")} · {question.topic} ·{" "}
            {position + 1} of {queue.length}
          </p>
          <h3 className="quiz-stem" ref={stemRef} tabIndex={-1}>
            {question.stem}
          </h3>

          {question.proposal ? (
            <div
              className={`review-proposal ${question.proposal.status === "ai-proposed" ? "" : "review-proposal-weak"}`}
            >
              <p className="eyebrow">
                MACHINE PROPOSAL · {question.proposal.confidence} confidence ·
                unverified
              </p>
              <p>
                {question.proposal.answerIndex === null
                  ? "No answer proposed: the model could not read this question reliably."
                  : `Option ${String.fromCharCode(65 + question.proposal.answerIndex)} — ${question.proposal.reasoning}`}
              </p>
            </div>
          ) : (
            <p className="content-note">
              No machine proposal yet. Pick the answer you know is right.
            </p>
          )}

          <div className="journey-answers">
            {question.options.map((o, i) => (
              <button
                key={`${question.id}-${i}`}
                className={`journey-answer ${picked === i ? "selected" : ""}`}
                aria-pressed={picked === i}
                onClick={() => setPicked(i)}
              >
                <span>{String.fromCharCode(65 + i)}</span>
                {o}
                <span className="answer-result">{picked === i ? "●" : ""}</span>
              </button>
            ))}
          </div>

          {question.sourceFull ? (
            <details className="review-raw">
              <summary>Raw OCR text</summary>
              <p>{question.sourceFull}</p>
            </details>
          ) : null}

          <div className="review-actions">
            <button
              className="check-button"
              onClick={confirm}
              disabled={picked === null}
            >
              {question.proposal?.answerIndex === picked
                ? "Approve this answer"
                : "Save this answer"}
            </button>
            <button
              className="filter-button"
              onClick={() => settle(null, "flagged")}
              title="The OCR is broken or no option is correct"
            >
              Flag as unusable
            </button>
            <button
              className="filter-button"
              onClick={() =>
                setIndex((i) => Math.min(i + 1, queue.length - 1))
              }
            >
              Skip for now
            </button>
          </div>
          <p className="review-hint">
            Keys: <kbd>1</kbd>–<kbd>4</kbd> choose · <kbd>Enter</kbd> save ·{" "}
            <kbd>F</kbd> flag · <kbd>←</kbd> <kbd>→</kbd> move
          </p>
          {keys[question.id] ? (
            <p className="content-note">
              Already settled as{" "}
              {keys[question.id].answer === null
                ? "unusable"
                : `option ${String.fromCharCode(65 + keys[question.id].answer!)}`}
              . Saving again replaces it.
            </p>
          ) : null}
        </div>
      )}
    </section>
  );
}
