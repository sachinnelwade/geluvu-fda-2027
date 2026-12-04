import { useState } from "react";
import {
  latestAttempts,
  type Foundation,
  type Lesson,
  type Progress,
  type Question,
} from "../lib/study";
export const subjectNames: Record<string, string> = {
  all: "All subjects",
  gk: "General knowledge",
  kannada: "ಕನ್ನಡ",
  english: "English",
  computer: "Computer",
};
export function PageHeading({
  kicker,
  title,
  description,
}: {
  kicker: string;
  title: string;
  description: string;
}) {
  return (
    <div className="view-heading">
      <p className="eyebrow">{kicker}</p>
      <h1>{title}</h1>
      <p>{description}</p>
    </div>
  );
}
export function LessonLibrary({
  data,
  progress,
  subject,
  setSubject,
  onOpen,
  onSave,
}: {
  data: Foundation;
  progress: Progress;
  subject: string;
  setSubject: (s: string) => void;
  onOpen: (l: Lesson) => void;
  onSave: (id: string) => void;
}) {
  const [search, setSearch] = useState(""),
    [saved, setSaved] = useState(false);
  const lessons = data.lessons.filter(
    (l) =>
      (subject === "all" || l.subject === subject) &&
      (!saved || progress.bookmarks.includes("l:" + l.id)) &&
      `${l.title} ${l.subtitle} ${l.topic}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  return (
    <>
      <PageHeading
        kicker="THE LIBRARY"
        title="Give knowledge a place."
        description="Short, connected lessons. Read for the structure, then test what remains."
      />
      <div className="filter-bar">
        <input
          aria-label="Search lessons"
          placeholder="Find a concept, topic, or lesson…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          aria-label="Filter by subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
        >
          {Object.entries(subjectNames).map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
        <button
          className={`filter-button ${saved ? "selected" : ""}`}
          aria-pressed={saved}
          onClick={() => setSaved((v) => !v)}
        >
          Saved only
        </button>
      </div>
      <p className="sub-copy">
        {lessons.length} lesson{lessons.length === 1 ? "" : "s"} · authored
        foundation curriculum
      </p>
      <div className="lesson-grid">
        {lessons.map((l) => (
          <article className={`lesson-card subject-${l.subject}`} key={l.id}>
            <div className="lesson-card-meta">
              <span>
                {subjectNames[l.subject]} / {l.topic}
              </span>
              <button
                aria-label={`${progress.bookmarks.includes("l:" + l.id) ? "Unsave" : "Save"} ${l.title}`}
                aria-pressed={progress.bookmarks.includes("l:" + l.id)}
                onClick={() => onSave("l:" + l.id)}
              >
                {progress.bookmarks.includes("l:" + l.id) ? "✦" : "✧"}
              </button>
            </div>
            <h2>{l.title}</h2>
            <p>{l.subtitle}</p>
            <div className="lesson-card-foot">
              <span>
                {l.minutes} min · {l.questionIds.length} recall questions
              </span>
              <span>{progress.completed[l.id] ? "Studied" : "New"}</span>
            </div>
            <button className="text-button" onClick={() => onOpen(l)}>
              {progress.completed[l.id] ? "Revisit lesson" : "Open lesson"}
            </button>
          </article>
        ))}
      </div>
      {!lessons.length && (
        <div className="empty-view">
          <h2>No lessons match this view.</h2>
          <p>Try another subject or search term, or save a lesson first.</p>
        </div>
      )}
      <div className="content-note">
        40 original foundation questions are ready for practice. The 1,221 OCR
        records are a separate archive awaiting text and answer review.
      </div>
    </>
  );
}
export function PracticeSetup({
  data,
  pastPapers,
  onStart,
}: {
  data: Foundation;
  pastPapers: Question[];
  onStart: (q: Question[], timed: boolean, mode: string) => void;
}) {
  // Past papers are the closer match to the real exam, so once any are keyed
  // they lead. With none keyed the control is not shown at all.
  const [source, setSource] = useState(pastPapers.length ? "past" : "foundation");
  const [subject, setSubject] = useState("all"),
    [topic, setTopic] = useState("all"),
    [count, setCount] = useState(10),
    [timed, setTimed] = useState(false);
  const available =
    source === "past"
      ? pastPapers
      : source === "both"
        ? [...data.questions, ...pastPapers]
        : data.questions;
  const topics = [
    ...new Set(
      available
        .filter((q) => subject === "all" || q.subject === subject)
        .map((q) => q.topic),
    ),
  ].sort();
  const pool = available.filter(
    (q) =>
      (subject === "all" || q.subject === subject) &&
      (topic === "all" || q.topic === topic),
  );
  return (
    <>
      <PageHeading
        kicker="THE PRACTICE ROOM"
        title="Know it under pressure."
        description="Build a focused set. Choose your answer, record confidence, then examine the reasoning."
      />
      <div className="setup-grid">
        <section className="setup-panel">
          {pastPapers.length ? (
            <label>
              Question source
              <select
                value={source}
                onChange={(e) => {
                  setSource(e.target.value);
                  setSubject("all");
                  setTopic("all");
                }}
              >
                <option value="past">
                  Past papers you have keyed ({pastPapers.length})
                </option>
                <option value="foundation">
                  Authored foundation ({data.questions.length})
                </option>
                <option value="both">Both sets</option>
              </select>
            </label>
          ) : null}
          <label>
            Subject
            <select
              value={subject}
              onChange={(e) => {
                setSubject(e.target.value);
                setTopic("all");
              }}
            >
              {Object.entries(subjectNames).map(([id, n]) => (
                <option key={id} value={id}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label>
            Topic
            <select value={topic} onChange={(e) => setTopic(e.target.value)}>
              <option value="all">All available topics</option>
              {topics.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label>
            Questions
            <select
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
            >
              {[5, 10, 20, 40].map((n) => (
                <option key={n} value={n}>
                  {n} questions
                </option>
              ))}
            </select>
          </label>
          <label className="switch-row">
            <input
              type="checkbox"
              checked={timed}
              onChange={(e) => setTimed(e.target.checked)}
            />
            <span>Timed drill · one minute per question</span>
          </label>
          <p className="sub-copy">
            {Math.min(count, pool.length)} of {pool.length} questions available
            in this set.{" "}
            {source === "foundation"
              ? "This is a foundation drill, not a full-length past-paper mock."
              : "Past-paper answers are the ones you settled yourself, not an official key."}
          </p>
          {pastPapers.length === 0 ? (
            <p className="content-note">
              Key some past-paper questions in Review to practise on real
              papers.
            </p>
          ) : null}
          <button
            className="primary-button"
            disabled={!pool.length}
            onClick={() => {
              const copy = [...pool];
              for (let i = copy.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [copy[i], copy[j]] = [copy[j], copy[i]];
              }
              onStart(
                copy.slice(0, count),
                timed,
                source === "past"
                  ? "past-paper"
                  : source === "both"
                    ? "mixed"
                    : "practice",
              );
            }}
          >
            Begin practice
          </button>
        </section>
        <section className="marking-panel">
          <span className="large-sigil">✳</span>
          <h2>Every choice has a consequence.</h2>
          <dl>
            <div>
              <dt>Correct</dt>
              <dd>+1</dd>
            </div>
            <div>
              <dt>Wrong or blank</dt>
              <dd>−0.25</dd>
            </div>
            <div>
              <dt>E · Not attempted</dt>
              <dd>0</dd>
            </div>
          </dl>
          <p>
            Confidence does not change your marks. It helps reveal which ideas
            need another look.
          </p>
        </section>
      </div>
    </>
  );
}
export function RevisionView({
  data,
  progress,
  onStart,
  onOpen,
  onSave,
}: {
  data: Foundation;
  progress: Progress;
  onStart: (q: Question[], timed: boolean, mode: string) => void;
  onOpen: (l: Lesson) => void;
  onSave: (id: string) => void;
}) {
  const [filter, setFilter] = useState("due");
  const latest = latestAttempts(progress.attempts);
  const map = new Map(latest.map((a) => [a.questionId, a]));
  const now = Date.now();
  const questions = data.questions.filter((q) => {
    const a = map.get(q.id);
    return filter === "saved"
      ? progress.bookmarks.includes("q:" + q.id)
      : filter === "errors"
        ? !!a && !a.correct
        : filter === "confident"
          ? !!a && !a.correct && a.confidence >= 80
          : !!a && Date.parse(a.dueAt) <= now;
  });
  return (
    <>
      <PageHeading
        kicker="THE RETURN"
        title="Make the connection hold."
        description="Revisit an idea because of evidence, not because a streak asks you to."
      />
      <div className="tabs-row">
        {[
          ["due", "Due now"],
          ["errors", "Latest mistakes"],
          ["confident", "Confident errors"],
          ["saved", "Saved questions"],
        ].map(([id, label]) => (
          <button
            key={id}
            className={filter === id ? "selected" : ""}
            aria-pressed={filter === id}
            onClick={() => setFilter(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="revision-summary">
        <span>
          <strong>{questions.length}</strong> questions in this view
        </span>
        <button
          className="primary-button"
          disabled={!questions.length}
          onClick={() => onStart(questions, false, "revision")}
        >
          Start this revision set
        </button>
      </div>
      {!questions.length ? (
        <div className="empty-view">
          <span>◎</span>
          <h2>
            {latest.length
              ? "Nothing in this view right now."
              : "Your return path starts with practice."}
          </h2>
          <p>
            {latest.length
              ? "Correct answers return after 1, 3, 7, 14, then 30 days; mistakes return in ten minutes. You can review mistakes sooner using the tabs above."
              : "Complete a practice set to build a revision queue from your own answers."}
          </p>
        </div>
      ) : (
        <div className="revision-list">
          {questions.map((q) => (
            <article key={q.id}>
              <div>
                <span className="eyebrow">
                  {q.subject} / {q.topic}
                </span>
                <h3>{q.stem}</h3>
                <p>
                  {map.has(q.id)
                    ? `Last confidence: ${map.get(q.id)!.confidence}% · ${map.get(q.id)!.correct ? "correct" : "revisit"}`
                    : "Saved for a future return"}
                </p>
              </div>
              <div>
                <button
                  className="text-button"
                  onClick={() =>
                    onOpen(data.lessons.find((l) => l.id === q.lessonId)!)
                  }
                >
                  Revisit lesson
                </button>
                <button
                  className="text-button"
                  onClick={() => onSave("q:" + q.id)}
                >
                  {progress.bookmarks.includes("q:" + q.id) ? "Unsave" : "Save"}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
export function ProgressView({
  data,
  progress,
}: {
  data: Foundation;
  progress: Progress;
}) {
  const scored = progress.attempts.filter((a) => typeof a.choice === "number");
  const correct = scored.filter((a) => a.correct).length;
  const confident = scored.filter((a) => a.confidence >= 80);
  const history = progress.sessions.slice(-12);
  return (
    <>
      <PageHeading
        kicker="THE EVIDENCE"
        title="See what is becoming familiar."
        description="These are your recorded sessions. Foundation results are evidence about these questions, not an estimate of your 200-mark exam score."
      />
      <div className="evidence-grid">
        <div>
          <span>Answer accuracy</span>
          <strong>
            {scored.length
              ? Math.round((correct / scored.length) * 100) + "%"
              : "—"}
          </strong>
          <small>{scored.length} attempted answers</small>
        </div>
        <div>
          <span>Lessons studied</span>
          <strong>
            {
              Object.keys(progress.completed).filter((id) =>
                data.lessons.some((l) => l.id === id),
              ).length
            }
            /{data.lessons.length}
          </strong>
          <small>Reading completion, not mastery</small>
        </div>
        <div>
          <span>Confident errors</span>
          <strong>{confident.filter((a) => !a.correct).length}</strong>
          <small>Across recorded attempts</small>
        </div>
        <div>
          <span>Sessions completed</span>
          <strong>{progress.sessions.length}</strong>
          <small>Practice, revision, and guided sessions</small>
        </div>
      </div>
      <h2 className="section-title">The subjects, from your answers.</h2>
      <div className="subject-evidence">
        {Object.entries(subjectNames)
          .filter(([s]) => s !== "all")
          .map(([s, n]) => {
            const a = scored.filter((a) => a.subject === s),
              c = a.filter((a) => a.correct).length;
            return (
              <article key={s}>
                <div>
                  <h3>{n}</h3>
                  <span>
                    {a.length
                      ? `${c}/${a.length} correct`
                      : "No recorded answers yet"}
                  </span>
                </div>
                <div className="evidence-track">
                  <span
                    style={{ width: `${a.length ? (c / a.length) * 100 : 0}%` }}
                  />
                </div>
              </article>
            );
          })}
      </div>
      <h2 className="section-title">Session history</h2>
      {!history.length ? (
        <p className="sub-copy">
          Your first completed session will appear here.
        </p>
      ) : (
        <div className="history-table">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Mode</th>
                <th>Correct</th>
                <th>Score</th>
              </tr>
            </thead>
            <tbody>
              {[...history].reverse().map((s) => (
                <tr key={s.id}>
                  <td>
                    {new Date(s.at).toLocaleString("en-IN", {
                      dateStyle: "medium",
                      timeStyle: "short",
                      timeZone: "Asia/Kolkata",
                    })}
                  </td>
                  <td>{s.mode}</td>
                  <td>
                    {s.correct}/{s.total}
                  </td>
                  <td>
                    {s.score.toFixed(2)} / {s.total}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
