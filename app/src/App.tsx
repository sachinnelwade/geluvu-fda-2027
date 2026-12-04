import { useEffect, useMemo, useState, type CSSProperties } from "react";
import {
  AnimatePresence,
  motion,
  MotionConfig,
  useReducedMotion,
} from "motion/react";
import { Icon } from "./components/Icon";
import { LivingField } from "./components/LivingField";
import { CurrentAffairs } from "./components/CurrentAffairs";
import { StudyJourney } from "./components/StudyJourney";
import { LessonReader } from "./features/LessonReader";
import { Quiz } from "./features/Quiz";
import {
  LessonLibrary,
  PracticeSetup,
  ProgressView,
  RevisionView,
  subjectNames,
  PageHeading,
} from "./features/StudyViews";
import { ReviewQueue } from "./features/ReviewQueue";
import { Settings } from "./features/Settings";
import { useProgress } from "./lib/useProgress";
import {
  latestAttempts,
  makeAttempt,
  pastPaperQuestions,
  validateFoundation,
  validateReviewBank,
  type AnswerKey,
  type Foundation,
  type ReviewBank,
  type Lesson,
  type Question,
  type Session,
  type Choice,
} from "./lib/study";
const pages = [
  ["today", "home", "Today"],
  ["library", "book", "Library"],
  ["practice", "spark", "Practice"],
  ["revision", "clock", "Revision"],
  ["affairs", "map", "Current affairs"],
  ["review", "check", "Review"],
  ["progress", "chart", "Progress"],
  ["settings", "settings", "Settings"],
];
const readRoute = () => {
  const r = location.hash.replace(/^#\/?/, "").split("?")[0];
  return pages.some(([id]) => id === r) ? r : "today";
};
const todayKey = (iso: string) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
export default function App() {
  const [route, setRoute] = useState(readRoute),
    [data, setData] = useState<Foundation | null>(null),
    [loadError, setLoadError] = useState(false),
    [subject, setSubject] = useState("all"),
    [active, setActive] = useState(0),
    [lesson, setLesson] = useState<Lesson | null>(null),
    [guided, setGuided] = useState(false),
    [quiz, setQuiz] = useState<{
      questions: Question[];
      timed: boolean;
      mode: string;
    } | null>(null),
    [notice, setNotice] = useState(""),
    [bank, setBank] = useState<ReviewBank | null>(null),
    [bankError, setBankError] = useState("");
  const { progress, update, error } = useProgress();
  const reduced = useReducedMotion();
  const still = !progress.settings.motion || !!reduced;
  const overlay = !!lesson || guided || !!quiz;
  useEffect(() => {
    const hash = () => {
      setRoute(readRoute());
      window.scrollTo({ top: 0, behavior: "instant" });
    };
    window.addEventListener("hashchange", hash);
    return () => window.removeEventListener("hashchange", hash);
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/content/foundation.json", { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then(validateFoundation)
      .then(setData)
      .catch(() => {
        if (!controller.signal.aborted) setLoadError(true);
      });
    return () => controller.abort();
  }, []);
  const hasKeys = Object.keys(progress.keys).length > 0;
  useEffect(() => {
    if (bank) return;
    if (route !== "review" && !(route === "practice" && hasKeys)) return;
    const controller = new AbortController();
    fetch("/content/review/past-papers.json", { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then(validateReviewBank)
      .then(setBank)
      .catch(() => {
        if (!controller.signal.aborted)
          setBankError(
            "The past-paper review bank could not be loaded. Rebuild it with scripts/build_review_bank.py.",
          );
      });
    return () => controller.abort();
  }, [route, bank, hasKeys]);
  const pastPapers = useMemo(
    () => (bank ? pastPaperQuestions(bank, progress.keys) : []),
    [bank, progress.keys],
  );
  const settleKey = (
    id: string,
    answer: number | null,
    source: AnswerKey["source"],
  ) =>
    update((p) => ({
      ...p,
      keys: { ...p.keys, [id]: { answer, at: new Date().toISOString(), source } },
    }));
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 6000);
    return () => clearTimeout(t);
  }, [notice]);
  const go = (id: string) => {
    location.hash = "/" + id;
  };
  const save = (id: string) =>
    update((p) => ({
      ...p,
      bookmarks: p.bookmarks.includes(id)
        ? p.bookmarks.filter((x) => x !== id)
        : [...p.bookmarks, id],
    }));
  const studied = (id: string) =>
    update((p) => ({
      ...p,
      completed: { ...p.completed, [id]: new Date().toISOString() },
    }));
  const openLesson = (l: Lesson) =>
    l.id === "kannada-varnamale" ? setGuided(true) : setLesson(l);
  const startQuiz = (questions: Question[], timed: boolean, mode: string) => {
    if (!questions.length) return;
    setLesson(null);
    setQuiz({ questions, timed, mode });
  };
  const storeSession = (
    choices: Record<string, Choice>,
    confidence: Record<string, number>,
    session: Session,
  ) => {
    if (!quiz) return;
    update((p) => {
      let attempts = [...p.attempts];
      for (const q of quiz.questions)
        attempts.push(
          makeAttempt(
            q,
            choices[q.id] === undefined ? "blank" : choices[q.id],
            confidence[q.id] ?? 50,
            attempts,
          ),
        );
      return { ...p, attempts, sessions: [...p.sessions, session] };
    });
  };
  const latest = latestAttempts(progress.attempts),
    due = latest.filter((a) => Date.parse(a.dueAt) <= Date.now()),
    confidentErrors = latest.filter(
      (a) => typeof a.choice === "number" && !a.correct && a.confidence >= 80,
    ),
    answered = progress.attempts.filter((a) => typeof a.choice === "number");
  const today = todayKey(new Date().toISOString());
  const completedToday =
    data?.lessons.filter(
      (l) =>
        progress.completed[l.id] &&
        todayKey(progress.completed[l.id]) === today,
    ) || [];
  const studiedMinutes = completedToday.reduce((n, l) => n + l.minutes, 0);
  const recent =
    data?.lessons.find((l) => !progress.completed[l.id]) || data?.lessons[0];
  return (
    <MotionConfig reducedMotion={still ? "always" : "user"}>
      <div
        className={`full-app ${still ? "motion-paused" : ""}`}
        style={
          {
            "--accent": ["#fe885f", "#b6b5e8", "#c8dca3", "#e4c586"][active],
          } as CSSProperties
        }
      >
        <aside className="app-navigation" inert={overlay}>
          <a href="#/today" className="nav-brand" aria-label="Geluvu home">
            <span className="nav-emblem">ಅ</span>
            <span>
              geluvu<small>ಗೆಲುವು</small>
            </span>
          </a>
          <nav aria-label="Main">
            {pages.map(([id, icon, name]) => (
              <a
                key={id}
                href={"#/" + id}
                aria-label={name}
                title={name}
                className={route === id ? "selected" : ""}
                aria-current={route === id ? "page" : undefined}
              >
                <Icon name={icon} />
                <span>{name}</span>
                {id === "revision" && due.length > 0 && (
                  <small>{due.length}</small>
                )}
              </a>
            ))}
          </nav>
          <div className="nav-intention">
            <span>THE INTENTION</span>
            <strong>
              190<small>/200</small>
            </strong>
            <p>
              Build the evidence.
              <br />
              Return to the work.
            </p>
          </div>
          <a className="device-status" href="#/settings">
            <span />
            Saved on this device
          </a>
        </aside>
        <div className="app-workspace" inert={overlay}>
          <header className="app-topbar">
            <div>
              <span className="topbar-kicker">YOUR PERSONAL STUDY SPACE</span>
              <span className="route-name">
                {pages.find(([id]) => id === route)?.[2]}
              </span>
            </div>
            <div className="topbar-right">
              <span>FDA 2027</span>
              <button
                className="motion-toggle"
                aria-label={
                  still ? "Enable ambient motion" : "Pause ambient motion"
                }
                aria-pressed={!progress.settings.motion}
                onClick={() =>
                  update((p) => ({
                    ...p,
                    settings: { ...p.settings, motion: !p.settings.motion },
                  }))
                }
              >
                <Icon name={still ? "play" : "pause"} />
                <span>{still ? "Motion at rest" : "Pause motion"}</span>
              </button>
              <a
                className="avatar"
                href="#/settings"
                aria-label="Your study settings"
              >
                S
              </a>
            </div>
          </header>
          {(notice || error) && (
            <div className="app-notice" role="status">
              {error || notice}
            </div>
          )}
          <main className="app-main">
            <AnimatePresence mode="wait">
              <motion.div
                key={route}
                initial={{ opacity: 0, y: still ? 0 : 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22 }}
              >
                {!data && route !== "affairs" && route !== "settings" ? (
                  <div className="empty-view">
                    <h1>
                      {loadError
                        ? "The library could not be loaded."
                        : "Opening your study space…"}
                    </h1>
                    <p>
                      {loadError
                        ? "Check your connection and reload. Your saved progress is still on this device."
                        : "Loading your lessons and questions."}
                    </p>
                    {loadError && (
                      <button
                        className="secondary-button"
                        onClick={() => location.reload()}
                      >
                        Try again
                      </button>
                    )}
                  </div>
                ) : route === "today" && data ? (
                  <>
                    <div className="page-meta">
                      <span>
                        <span className="live-mark" />A PRACTICE IN BECOMING
                      </span>
                      <span>
                        {new Date().toLocaleDateString("en-IN", {
                          timeZone: "Asia/Kolkata",
                          weekday: "long",
                          day: "numeric",
                          month: "long",
                        })}
                      </span>
                    </div>
                    <section className="hero app-hero">
                      <div className="hero-copy">
                        <p className="eyebrow">THE DISTANCE IS LEARNABLE.</p>
                        <h1>
                          <span className="word-reveal">Make it</span>
                          <em>second nature.</em>
                        </h1>
                        <p className="hero-description">
                          Not just something you know.
                          <br />
                          Something you can call on, under pressure.
                        </p>
                        <div className="session-action">
                          <motion.button
                            whileTap={{ scale: 0.97 }}
                            className="primary-button"
                            onClick={() => recent && openLesson(recent)}
                          >
                            <Icon name="spark" />
                            {Object.keys(progress.completed).length
                              ? "Continue my learning"
                              : "Begin with one connection"}
                          </motion.button>
                          <span>
                            {recent?.title} · {recent?.minutes} min
                          </span>
                        </div>
                      </div>
                      <div className="goal-field">
                        <LivingField
                          subject={active}
                          paused={still || overlay}
                        />
                      </div>
                    </section>
                    <div className="today-evidence">
                      <button onClick={() => go("progress")}>
                        <span>Answer accuracy</span>
                        <strong>
                          {answered.length
                            ? Math.round(
                                (answered.filter((a) => a.correct).length /
                                  answered.length) *
                                  100,
                              ) + "%"
                            : "—"}
                        </strong>
                        <small>{answered.length} attempted answers</small>
                      </button>
                      <button onClick={() => go("revision")}>
                        <span>Ready to revisit</span>
                        <strong>{due.length}</strong>
                        <small>
                          {confidentErrors.length} latest confident errors
                        </small>
                      </button>
                      <button onClick={() => go("library")}>
                        <span>Today’s reading</span>
                        <strong>
                          {studiedMinutes}
                          <small> / {progress.settings.dailyMinutes} min</small>
                        </strong>
                        <small>Based on lessons marked studied</small>
                      </button>
                    </div>
                    <div className="dashboard-section-heading">
                      <div>
                        <p className="eyebrow">FOUR WAYS IN</p>
                        <h2>Choose where to build.</h2>
                      </div>
                      <button
                        className="text-button"
                        onClick={() => go("library")}
                      >
                        Explore the library
                      </button>
                    </div>
                    <div className="subject-doors">
                      {[
                        ["kannada", "ಅ", "ಕನ್ನಡ"],
                        ["gk", "◎", "General knowledge"],
                        ["english", "Aa", "English"],
                        ["computer", "⌘", "Computer"],
                      ].map(([id, glyph, name], i) => (
                        <button
                          key={id}
                          className={active === i ? "selected" : ""}
                          onPointerEnter={() => setActive(i)}
                          onFocus={() => setActive(i)}
                          onClick={() => {
                            setSubject(id);
                            setActive(i);
                            go("library");
                          }}
                        >
                          <span>{glyph}</span>
                          <h3>{name}</h3>
                          <small>
                            {
                              data.lessons.filter((l) => l.subject === id)
                                .length
                            }{" "}
                            lessons ·{" "}
                            {
                              data.questions.filter((q) => q.subject === id)
                                .length
                            }{" "}
                            questions
                          </small>
                        </button>
                      ))}
                    </div>
                    <div className="today-next">
                      <section>
                        <p className="eyebrow">ONE MEANINGFUL NEXT STEP</p>
                        <h2>
                          {due.length
                            ? "Return to what is ready."
                            : recent?.title}
                        </h2>
                        <p>
                          {due.length
                            ? "A short revision set built from your recorded answers."
                            : recent?.subtitle}
                        </p>
                        <button
                          className="text-button"
                          onClick={() =>
                            due.length
                              ? go("revision")
                              : recent && openLesson(recent)
                          }
                        >
                          {due.length
                            ? "Open my revision queue"
                            : "Open this lesson"}
                        </button>
                      </section>
                      <section>
                        <p className="eyebrow">THE WORLD, WITH CONTEXT</p>
                        <h2>Current affairs, connected.</h2>
                        <p>
                          The daily cloud brief brings official sources into
                          your study space. Read the facts and their exam
                          connections.
                        </p>
                        <button
                          className="text-button"
                          onClick={() => go("affairs")}
                        >
                          Read the latest brief
                        </button>
                      </section>
                    </div>
                  </>
                ) : route === "library" && data ? (
                  <LessonLibrary
                    data={data}
                    progress={progress}
                    subject={subject}
                    setSubject={setSubject}
                    onOpen={openLesson}
                    onSave={save}
                  />
                ) : route === "practice" && data ? (
                  <PracticeSetup
                    // The bank arrives after this mounts, so remount once it
                    // does and let the default source pick itself again.
                    key={pastPapers.length ? "with-past-papers" : "foundation"}
                    data={data}
                    pastPapers={pastPapers}
                    onStart={startQuiz}
                  />
                ) : route === "revision" && data ? (
                  <RevisionView
                    data={data}
                    progress={progress}
                    onStart={startQuiz}
                    onOpen={openLesson}
                    onSave={save}
                  />
                ) : route === "progress" && data ? (
                  <ProgressView data={data} progress={progress} />
                ) : route === "affairs" ? (
                  <>
                    <PageHeading
                      kicker="THE DAILY EDITION"
                      title="The world is part of the syllabus."
                      description="Source-backed current affairs, researched daily. Separate a development from an opinion—and a draft answer from a checked one."
                    />
                    <CurrentAffairs saved={progress.bookmarks} onSave={save} />
                  </>
                ) : route === "review" ? (
                  bank ? (
                    <ReviewQueue
                      bank={bank}
                      keys={progress.keys}
                      onSettle={settleKey}
                    />
                  ) : (
                    <div className="empty-view">
                      <p>{bankError || "Loading the past-paper bank\u2026"}</p>
                    </div>
                  )
                ) : route === "settings" ? (
                  <Settings
                    progress={progress}
                    update={update}
                    onNotice={setNotice}
                  />
                ) : null}
              </motion.div>
            </AnimatePresence>
            <footer className="app-footer">
              <span>A little less unfamiliar. Every day.</span>
              <span>
                Foundation library · original lessons · source-backed daily
                briefs
              </span>
            </footer>
          </main>
        </div>
        <AnimatePresence>
          {guided && (
            <StudyJourney
              paused={still}
              onClose={(result) => {
                setGuided(false);
                if (result) {
                  studied("kannada-varnamale");
                  update((p) => ({
                    ...p,
                    sessions: [
                      ...p.sessions,
                      {
                        id: crypto.randomUUID(),
                        at: new Date().toISOString(),
                        mode: "guided",
                        total: result.total,
                        correct: result.correct,
                        wrong: result.total - result.correct,
                        skipped: 0,
                        blank: 0,
                        score:
                          result.correct -
                          0.25 * (result.total - result.correct),
                      },
                    ],
                  }));
                  setNotice(
                    "Your guided session and lesson completion are saved on this device.",
                  );
                }
              }}
            />
          )}
        </AnimatePresence>
        {lesson && data && (
          <LessonReader
            lesson={lesson}
            complete={!!progress.completed[lesson.id]}
            saved={progress.bookmarks.includes("l:" + lesson.id)}
            onClose={() => setLesson(null)}
            onComplete={() => {
              studied(lesson.id);
              setNotice("Lesson marked as studied.");
            }}
            onBookmark={() => save("l:" + lesson.id)}
            onPractice={() =>
              startQuiz(
                data.questions.filter((q) => q.lessonId === lesson.id),
                false,
                "practice",
              )
            }
          />
        )}
        {quiz && (
          <Quiz
            {...quiz}
            onClose={() => setQuiz(null)}
            onSave={storeSession}
            bookmarks={progress.bookmarks}
            onBookmark={save}
          />
        )}
      </div>
    </MotionConfig>
  );
}
