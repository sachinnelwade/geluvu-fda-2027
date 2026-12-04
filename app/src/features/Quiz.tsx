import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { grade, type Choice, type Question, type Session } from "../lib/study";
import { useDialog } from "../lib/useDialog";
type Props = {
  questions: Question[];
  timed: boolean;
  mode: string;
  onClose: () => void;
  onSave: (
    choices: Record<string, Choice>,
    confidence: Record<string, number>,
    session: Session,
  ) => void;
  bookmarks: string[];
  onBookmark: (id: string) => void;
};
export function Quiz({
  questions,
  timed,
  mode,
  onClose,
  onSave,
  bookmarks,
  onBookmark,
}: Props) {
  const [index, setIndex] = useState(0),
    [choices, setChoices] = useState<Record<string, Choice>>({}),
    [confidence, setConfidence] = useState<Record<string, number>>({}),
    [result, setResult] = useState<Session | null>(null),
    [dialog, setDialog] = useState<"leave" | "submit" | null>(null),
    [seconds, setSeconds] = useState(questions.length * 60);
  const saved = useRef(false),
    deadline = useRef(Date.now() + questions.length * 60000),
    finishRef = useRef<() => void>(() => {});
  const panel = useDialog(() =>
    dialog ? setDialog(null) : result ? onClose() : setDialog("leave"),
  );
  const questionHeading = useRef<HTMLHeadingElement>(null),
    resultHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    panel.current?.scrollTo({ top: 0, behavior: "instant" });
    questionHeading.current?.focus({ preventScroll: true });
  }, [index]);
  useEffect(() => {
    if (result) {
      panel.current?.scrollTo({ top: 0, behavior: "instant" });
      resultHeading.current?.focus({ preventScroll: true });
    }
  }, [result]);
  const q = questions[index];
  const submit = () => {
    if (saved.current) return;
    saved.current = true;
    const session = {
      id: crypto.randomUUID(),
      at: new Date().toISOString(),
      mode,
      ...grade(questions, choices),
    };
    onSave(choices, confidence, session);
    setResult(session);
    setDialog(null);
    panel.current?.scrollTo({ top: 0 });
  };
  finishRef.current = submit;
  useEffect(() => {
    if (!timed || result) return;
    const timer = setInterval(() => {
      const left = Math.max(
        0,
        Math.ceil((deadline.current - Date.now()) / 1000),
      );
      setSeconds(left);
      if (left === 0) finishRef.current();
    }, 250);
    return () => clearInterval(timer);
  }, [timed, result]);
  const unanswered = questions.filter(
    (q) => choices[q.id] === undefined,
  ).length;
  return (
    <motion.div
      className="study-journey quiz-dialog"
      role="dialog"
      aria-modal="true"
      aria-label="Practice session"
      tabIndex={-1}
      ref={panel}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      <header className="journey-header">
        <span className="journey-brand">
          geluvu<span>{mode === "revision" ? "Revision" : "Practice"}</span>
        </span>
        <span className="quiz-timer">
          {timed && !result
            ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`
            : "At your pace"}
        </span>
        <button
          className="journey-close"
          onClick={() => (result ? onClose() : setDialog("leave"))}
        >
          {result ? "Back to my space" : "End session"}
        </button>
      </header>
      {result ? (
        <main className="quiz-body">
          <p className="journey-kicker">A RECORD OF THIS SESSION</p>
          <h1 ref={resultHeading} tabIndex={-1}>
            Keep the reason.
            <br />
            <em>Build from here.</em>
          </h1>
          <div className="result-score">
            <strong>{result.score.toFixed(2)}</strong>
            <span>
              / {result.total} · foundation {mode}
            </span>
          </div>
          <div className="result-metrics">
            <span>
              <b>{result.correct}</b> Correct
            </span>
            <span>
              <b>{result.wrong}</b> Wrong
            </span>
            <span>
              <b>{result.skipped}</b> Not attempted
            </span>
            <span>
              <b>{result.blank}</b> Blank
            </span>
          </div>
          <p className="sub-copy">
            +1 correct · −0.25 wrong or blank · 0 for the explicit fifth choice.
            This short foundation set does not predict your exam score.
          </p>
          <h2 className="section-title">
            The reasoning, question by question.
          </h2>
          <div className="answer-review">
            {questions.map((item, i) => {
              const c = choices[item.id];
              return (
                <article key={item.id}>
                  <div className="review-top">
                    <span>
                      {String(i + 1).padStart(2, "0")} / {item.subject}
                    </span>
                    <span
                      className={
                        c === item.correctIndex ? "text-success" : "text-warm"
                      }
                    >
                      {c === item.correctIndex
                        ? "Correct"
                        : c === null
                          ? "Not attempted"
                          : c === undefined
                            ? "Blank"
                            : "Revisit"}
                    </span>
                  </div>
                  <h3>{item.stem}</h3>
                  <p>
                    Your choice:{" "}
                    {typeof c === "number"
                      ? item.options[c]
                      : c === null
                        ? "Fifth choice: not attempted"
                        : "Unmarked"}{" "}
                    · Confidence: {confidence[item.id] ?? 50}%
                  </p>
                  <p className="correct-copy">
                    Answer: {item.options[item.correctIndex]}
                  </p>
                  <p>{item.explanation}</p>
                  <small>{item.source}</small>
                  <button
                    className="text-button"
                    onClick={() => onBookmark("q:" + item.id)}
                  >
                    {bookmarks.includes("q:" + item.id)
                      ? "Remove saved question"
                      : "Save for revision"}
                  </button>
                </article>
              );
            })}
          </div>
          <button className="primary-button" onClick={onClose}>
            Return to my space
          </button>
        </main>
      ) : (
        <main className="quiz-body">
          <div className="quiz-meta">
            <span>
              {mode === "revision"
                ? "RETURN TO THE CONNECTION"
                : mode === "past-paper"
                  ? "PAST PAPER PRACTICE"
                  : mode === "mixed"
                    ? "MIXED PRACTICE"
                    : "FOUNDATION PRACTICE"}{" "}
              · {q.subject.toUpperCase()}
            </span>
            <span>
              {index + 1} / {questions.length}
            </span>
          </div>
          <div className="quiz-progress">
            <span
              style={{ width: `${((index + 1) / questions.length) * 100}%` }}
            />
          </div>
          <div className="quiz-layout">
            <section key={q.id}>
              <p className="sub-copy">{q.topic} · {q.source}</p>
              <h1 ref={questionHeading} tabIndex={-1} className="quiz-stem">
                {q.stem}
              </h1>
              <div className="journey-answers">
                {q.options.map((o, i) => (
                  <button
                    key={o}
                    className={`journey-answer ${choices[q.id] === i ? "selected" : ""}`}
                    aria-pressed={choices[q.id] === i}
                    onClick={() => setChoices((c) => ({ ...c, [q.id]: i }))}
                  >
                    <span>{String.fromCharCode(65 + i)}</span>
                    {o}
                    <span className="answer-result">
                      {choices[q.id] === i ? "●" : ""}
                    </span>
                  </button>
                ))}
                <button
                  className={`journey-answer skip-choice ${choices[q.id] === null ? "selected" : ""}`}
                  aria-pressed={choices[q.id] === null}
                  onClick={() => setChoices((c) => ({ ...c, [q.id]: null }))}
                >
                  <span>E</span>Not attempted
                  <span className="answer-result">
                    {choices[q.id] === null ? "●" : ""}
                  </span>
                </button>
              </div>
              <label className="quiz-confidence">
                My confidence <strong>{confidence[q.id] ?? 50}%</strong>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={confidence[q.id] ?? 50}
                  onChange={(e) =>
                    setConfidence((c) => ({
                      ...c,
                      [q.id]: Number(e.target.value),
                    }))
                  }
                />
              </label>
              <div className="quiz-controls">
                <button
                  className="secondary-button"
                  disabled={index === 0}
                  onClick={() => setIndex((i) => i - 1)}
                >
                  Previous
                </button>
                {index < questions.length - 1 ? (
                  <button
                    className="primary-button"
                    onClick={() => setIndex((i) => i + 1)}
                  >
                    Next question
                  </button>
                ) : (
                  <button
                    className="primary-button"
                    onClick={() =>
                      unanswered ? setDialog("submit") : submit()
                    }
                  >
                    Review my session
                  </button>
                )}
              </div>
            </section>
            <aside className="question-index">
              <p className="eyebrow">YOUR ANSWER SHEET</p>
              <div>
                {questions.map((item, i) => (
                  <button
                    key={item.id}
                    className={`${i === index ? "current" : ""} ${choices[item.id] !== undefined ? "answered" : ""}`}
                    aria-label={`Question ${i + 1}${choices[item.id] !== undefined ? ", marked" : ""}`}
                    aria-current={i === index ? "step" : undefined}
                    onClick={() => setIndex(i)}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
              <p>
                {questions.length - unanswered} marked · {unanswered} blank
              </p>
              <p>
                Mark E when you intentionally skip. A blank row is different.
              </p>
              <button
                className="text-button"
                onClick={() => (unanswered ? setDialog("submit") : submit())}
              >
                Submit session
              </button>
            </aside>
          </div>
        </main>
      )}
      {dialog && (
        <div className="exit-scrim">
          <div
            className="exit-card"
            role="alertdialog"
            aria-labelledby="quiz-confirm"
          >
            <h2 id="quiz-confirm">
              {dialog === "leave"
                ? "Leave this session?"
                : `${unanswered} question${unanswered === 1 ? " is" : "s are"} blank.`}
            </h2>
            <p>
              {dialog === "leave"
                ? "Answers in this unfinished session have not been saved."
                : "Unmarked questions cost 0.25 each in this practice score. You can return and explicitly mark E to skip."}
            </p>
            <div>
              <button
                autoFocus
                className="primary-button"
                onClick={() => setDialog(null)}
              >
                Keep practising
              </button>
              <button
                className="text-button"
                onClick={() => (dialog === "leave" ? onClose() : submit())}
              >
                {dialog === "leave"
                  ? "Leave without saving"
                  : "Submit with blanks"}
              </button>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}
