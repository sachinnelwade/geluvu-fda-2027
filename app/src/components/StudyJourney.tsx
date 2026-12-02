import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Icon } from "./Icon";

const stages = ["Notice", "Rebuild", "Recall", "Reconnect"];
type Group = {
  name: string;
  english: string;
  count: number;
  example: string;
  color: string;
};
type Question = {
  stem: string;
  options: string[];
  answer: number;
  why: string;
  wrong: string[];
};
type Lesson = { id: string; groups: Group[]; questions: Question[] };
type JourneyProps = {
  paused: boolean;
  onClose: (evidence?: {
    correct: number;
    total: number;
    confidentErrors: number;
  }) => void;
};

export function StudyJourney(props: JourneyProps) {
  const [lesson, setLesson] = useState<Lesson | null>(null),
    [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/content/lessons/kannada/varnamale.json", {
      signal: controller.signal,
    })
      .then((r) => {
        if (!r.ok) throw new Error("Lesson unavailable");
        return r.json();
      })
      .then((data) => {
        if (
          data.id !== "kannada-varnamale" ||
          !Array.isArray(data.groups) ||
          data.groups.length !== 3 ||
          !data.groups.every(
            (g: Group, i: number) =>
              g.count === [13, 2, 34][i] &&
              typeof g.name === "string" &&
              typeof g.english === "string" &&
              typeof g.example === "string" &&
              /^#[a-f0-9]{6}$/i.test(g.color),
          ) ||
          !Array.isArray(data.questions) ||
          data.questions.length !== 2 ||
          !data.questions.every(
            (q: Question) =>
              typeof q.stem === "string" &&
              Array.isArray(q.options) &&
              q.options.length === 4 &&
              q.options.every((o) => typeof o === "string") &&
              Number.isInteger(q.answer) &&
              q.answer >= 0 &&
              q.answer < 4 &&
              typeof q.why === "string" &&
              Array.isArray(q.wrong) &&
              q.wrong.length === 4 &&
              q.wrong.every((w) => typeof w === "string"),
          )
        )
          throw new Error("Invalid lesson data");
        setLesson(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, []);
  if (!lesson)
    return (
      <div
        className="study-journey lesson-loading"
        role="dialog"
        aria-modal="true"
        aria-label="Loading Kannada lesson"
      >
        <p role="status">
          {failed
            ? "The lesson could not be loaded. Return to the field and try again."
            : "Opening your Kannada lesson…"}
        </p>
        <button className="text-button" onClick={() => props.onClose()}>
          Back to the field
        </button>
      </div>
    );
  return <LearningSession {...props} lesson={lesson} />;
}

type Attempt = { correct: boolean; confidence: number };

function ConfidenceDial({
  value,
  onChange,
}: {
  value: number | null;
  onChange: (n: number) => void;
}) {
  const angle = -125 + (value ?? 50) * 2.5;
  return (
    <div className="certainty-instrument">
      <div className="dial" aria-hidden="true">
        <svg viewBox="0 0 180 120">
          <path
            d="M29 98 A72 72 0 1 1 151 98"
            fill="none"
            stroke="#414644"
            strokeWidth="1"
          />
          {Array.from({ length: 21 }, (_, i) => {
            const t = ((-215 + i * 12.5) * Math.PI) / 180;
            return (
              <line
                key={i}
                x1={90 + Math.cos(t) * 65}
                y1={65 + Math.sin(t) * 65}
                x2={90 + Math.cos(t) * (i % 5 === 0 ? 55 : 60)}
                y2={65 + Math.sin(t) * (i % 5 === 0 ? 55 : 60)}
                stroke={
                  value !== null && i <= value / 5 ? "#f5b58c" : "#687168"
                }
                strokeWidth="1"
              />
            );
          })}
          <motion.g
            animate={{ rotate: angle }}
            style={{ transformOrigin: "90px 65px" }}
            transition={{ type: "spring", stiffness: 150, damping: 22 }}
          >
            <path d="M90 65v-46" stroke="#f8c49f" strokeWidth="1.5" />
            <circle cx="90" cy="65" r="4" fill="#f8c49f" />
          </motion.g>
        </svg>
        <span>
          {value === null ? "—" : value}
          <small>{value === null ? "SET CERTAINTY" : "% CERTAIN"}</small>
        </span>
      </div>
      <div className="certainty-control">
        <label htmlFor="certainty">How certain do you feel?</label>
        <p>Commit to the answer. Notice your certainty.</p>
        <input
          id="certainty"
          type="range"
          min="0"
          max="100"
          step="5"
          value={value ?? 50}
          onPointerDown={() => {
            if (value === null) onChange(50);
          }}
          onChange={(e) => onChange(Number(e.target.value))}
          aria-valuetext={
            value === null ? "Not set" : `${value} percent certain`
          }
        />
        <div className="range-labels">
          <button onClick={() => onChange(10)}>A guess</button>
          <button onClick={() => onChange(50)}>In between</button>
          <button onClick={() => onChange(95)}>Certain</button>
        </div>
      </div>
    </div>
  );
}

function LearningSession({
  onClose,
  paused,
  lesson,
}: {
  lesson: Lesson;
  onClose: (evidence?: {
    correct: number;
    total: number;
    confidentErrors: number;
  }) => void;
  paused: boolean;
}) {
  const { groups, questions } = lesson;
  const [stage, setStage] = useState(0),
    [slot, setSlot] = useState(0),
    [placed, setPlaced] = useState<(number | null)[]>([null, null, null]),
    [rebuildChecked, setRebuildChecked] = useState(false);
  const [round, setRound] = useState(0),
    [answer, setAnswer] = useState<number | null>(null),
    [certainty, setCertainty] = useState<number | null>(null),
    [revealed, setRevealed] = useState(false),
    [attempts, setAttempts] = useState<Attempt[]>([]),
    [done, setDone] = useState(false);
  const [showExit, setShowExit] = useState(false);
  const reduced = useReducedMotion();
  const heading = useRef<HTMLHeadingElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const entry = useRef<Element | null>(null);
  const feedback = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const q = questions[round],
    correct = answer === q.answer,
    rebuildCorrect = placed.every((n, i) => n === groups[i].count);
  useEffect(() => {
    entry.current = document.activeElement;
    const y = window.scrollY;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
      window.scrollTo({ top: y, behavior: "instant" });
      if (entry.current instanceof HTMLElement)
        entry.current.focus({ preventScroll: true });
    };
  }, []);
  useEffect(() => {
    panel.current?.scrollTo({ top: 0, behavior: "instant" });
  }, [stage, round, done]);
  const nextRound = () => {
    setRound(1);
    setAnswer(null);
    setCertainty(null);
    setRevealed(false);
    setStage(3);
  };
  const reveal = () => {
    setRevealed(true);
    setAttempts((a) => [...a, { correct, confidence: certainty! }]);
  };
  const finish = () =>
    onClose({
      correct: attempts.filter((a) => a.correct).length,
      total: attempts.length,
      confidentErrors: attempts.filter((a) => !a.correct && a.confidence >= 80)
        .length,
    });
  const keepLearning = () => {
    setShowExit(false);
    closeButton.current?.focus({ preventScroll: true });
  };
  const settle = () => {
    panel.current?.scrollTo({ top: 0, behavior: "instant" });
    heading.current?.focus({ preventScroll: true });
  };
  const exit = () => {
    if (done) finish();
    else setShowExit(true);
  };
  return (
    <motion.div
      className="study-journey"
      role="dialog"
      aria-modal="true"
      aria-label="Kannada learning sequence"
      tabIndex={-1}
      ref={panel}
      initial={
        reduced || paused
          ? { opacity: 0 }
          : { clipPath: "circle(0% at 72% 35%)" }
      }
      animate={
        reduced || paused
          ? { opacity: 1 }
          : { clipPath: "circle(160% at 72% 35%)" }
      }
      exit={{ opacity: 0, transition: { duration: 0.25 } }}
      transition={{
        duration: reduced || paused ? 0.2 : 0.9,
        ease: [0.22, 1, 0.36, 1],
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          showExit ? keepLearning() : exit();
        }
        if (e.key === "Tab") {
          const scope = showExit
            ? panel.current?.querySelector(".exit-card")
            : panel.current;
          const items = scope?.querySelectorAll<HTMLElement>(
            'button:not(:disabled),input,[tabindex="0"]',
          );
          if (!items?.length) return;
          const first = items[0],
            last = items[items.length - 1];
          if (
            e.shiftKey &&
            (document.activeElement === first ||
              document.activeElement === panel.current)
          ) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }}
    >
      <header className="journey-header">
        <button className="journey-brand" onClick={exit}>
          geluvu<span>ಗೆಲುವು</span>
        </button>
        <span className="journey-edition">The sound beneath the letter.</span>
        <button ref={closeButton} className="journey-close" onClick={exit}>
          Back to the field <Icon name="close" />
        </button>
      </header>
      <div
        className="journey-progress"
        aria-label={`Step ${Math.min(stage + 1, 4)} of 4`}
      >
        <div className="journey-progress-line">
          <motion.span
            animate={{ width: done ? "100%" : `${((stage + 1) / 4) * 100}%` }}
            transition={{ duration: 0.6 }}
          />
        </div>
        {stages.map((s, i) => (
          <span
            key={s}
            className={
              stage === i && !done
                ? "current"
                : stage > i || done
                  ? "complete"
                  : ""
            }
          >
            {stage > i || done ? "✓" : String(i + 1).padStart(2, "0")}{" "}
            <span>{s}</span>
          </span>
        ))}
      </div>
      <AnimatePresence
        mode="wait"
        onExitComplete={() => heading.current?.focus({ preventScroll: true })}
      >
        {done ? (
          <motion.main
            onAnimationComplete={settle}
            key="complete"
            className="journey-complete journey-body"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            <div className="completed-glyph" lang="kn">
              ಅ
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", delay: 0.2 }}
              >
                ✳
              </motion.span>
            </div>
            <p className="journey-kicker">ONE CONCEPT, MORE CONNECTED.</p>
            <h1 ref={heading} tabIndex={-1}>
              A little less
              <br />
              <em>unfamiliar.</em>
            </h1>
            <p>You noticed the structure, rebuilt it, and returned to it.</p>
            <div className="completion-equation">
              {groups.map((g, i) => (
                <span key={g.name}>
                  {i > 0 && <i>+</i>}
                  <strong style={{ color: g.color }}>{g.count}</strong>
                  <small lang="kn">{g.name}</small>
                </span>
              ))}
              <span>
                <i>=</i>
                <strong>49</strong>
                <small>letters</small>
              </span>
            </div>
            <div className="session-evidence">
              <div>
                <strong>
                  {attempts.filter((a) => a.correct).length}/{attempts.length}
                </strong>
                <span>Recall answers correct</span>
              </div>
              <div>
                <strong>
                  {
                    attempts.filter((a) => !a.correct && a.confidence >= 80)
                      .length
                  }
                </strong>
                <span>Confident errors to revisit</span>
              </div>
            </div>
            <p className="completion-note">
              This is evidence from one short session, not a mastery score.
              Return to this idea in a later session, without the lesson in
              view.
            </p>
            <button className="primary-button" onClick={finish}>
              Return to my field
            </button>
          </motion.main>
        ) : (
          <motion.main
            onAnimationComplete={settle}
            key={`${stage}-${round}`}
            className={`journey-body stage-${stage}`}
            initial={{
              opacity: 0,
              y: 20,
              filter: reduced || paused ? "none" : "blur(5px)",
            }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.4 }}
          >
            {stage === 0 ? (
              <>
                <div className="lesson-intro">
                  <div>
                    <p className="journey-kicker">
                      ಕನ್ನಡ / ವರ್ಣಮಾಲೆ / THE FIRST CONNECTION
                    </p>
                    <h1 ref={heading} tabIndex={-1}>
                      A sound. <br />A shape.
                      <br />
                      <em>A structure.</em>
                    </h1>
                    <p>
                      Forty-nine letters feel like a list.
                      <br />
                      Three families give them a place.
                    </p>
                    <button
                      className="primary-button"
                      onClick={() => setStage(1)}
                    >
                      Let me rebuild it <Icon name="spark" />
                    </button>
                  </div>
                  <div className="letter-scene">
                    <div className="letter-orbits" aria-hidden="true">
                      {[0, 1, 2].map((i) => (
                        <motion.span
                          key={i}
                          animate={
                            !paused && !reduced
                              ? { rotate: i % 2 ? [-15, 345] : [15, -345] }
                              : { rotate: 15 }
                          }
                          transition={{
                            duration: 38 + i * 13,
                            repeat: Infinity,
                            ease: "linear",
                          }}
                          style={{
                            inset: `${i * 25}px`,
                            borderColor: groups[i].color + "50",
                          }}
                        />
                      ))}
                    </div>
                    <motion.span
                      className="hero-letter"
                      lang="kn"
                      animate={!paused && !reduced ? { y: [0, -7, 0] } : {}}
                      transition={{
                        duration: 6,
                        repeat: Infinity,
                        ease: "easeInOut",
                      }}
                    >
                      ಅ
                    </motion.span>
                    <span className="letter-caption">ಅ · a beginning</span>
                    <span className="orbit-label label-vowel">
                      13 <span lang="kn">ಸ್ವರ</span>
                    </span>
                    <span className="orbit-label label-yoga">
                      2 <span lang="kn">ಯೋಗವಾಹ</span>
                    </span>
                    <span className="orbit-label label-consonant">
                      34 <span lang="kn">ವ್ಯಂಜನ</span>
                    </span>
                  </div>
                </div>
                <section
                  className="letter-families"
                  aria-label="Three alphabet families"
                >
                  {groups.map((g, i) => (
                    <motion.article
                      key={g.name}
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.2 + i * 0.13 }}
                    >
                      <span className="family-count" style={{ color: g.color }}>
                        {g.count}
                      </span>
                      <h2 lang="kn">{g.name}</h2>
                      <span>{g.english}</span>
                      <p lang="kn">{g.example}</p>
                    </motion.article>
                  ))}
                </section>
                <p className="lesson-source">
                  Based on your Kannada lesson 1 · the 49-letter classification.
                  Historical classifications can differ.
                </p>
              </>
            ) : stage === 1 ? (
              <>
                <p className="journey-kicker">
                  REBUILD / MAKE THE STRUCTURE YOURS
                </p>
                <h1 ref={heading} tabIndex={-1}>
                  Give each family
                  <br />
                  <em>its number.</em>
                </h1>
                <p className="journey-description">
                  Choose a family, then choose its count. The lesson is out of
                  view.
                </p>
                <div
                  className="rebuild-slots"
                  role="group"
                  aria-label="Alphabet families"
                >
                  {groups.map((g, i) => (
                    <button
                      className={`rebuild-slot ${slot === i ? "selected" : ""} ${rebuildChecked ? (placed[i] === g.count ? "right" : "wrong") : ""}`}
                      key={g.name}
                      aria-pressed={slot === i}
                      onClick={() => {
                        setSlot(i);
                        setRebuildChecked(false);
                      }}
                    >
                      <span lang="kn">{g.name}</span>
                      <small>{g.english}</small>
                      <AnimatePresence mode="wait">
                        <motion.strong
                          key={placed[i] ?? "empty"}
                          initial={{ opacity: 0, y: 15 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -15 }}
                          style={{ color: g.color }}
                        >
                          {placed[i] ?? "?"}
                        </motion.strong>
                      </AnimatePresence>
                      <span className="slot-instruction">
                        {rebuildChecked
                          ? placed[i] === g.count
                            ? "Connected"
                            : "Revisit this"
                          : slot === i
                            ? "Choose a number below"
                            : "Select this family"}
                      </span>
                    </button>
                  ))}
                </div>
                <div
                  className="number-bank"
                  role="group"
                  aria-label="Available counts"
                >
                  {[34, 13, 2].map((n) => (
                    <motion.button
                      whileTap={{ scale: 0.9 }}
                      key={n}
                      onClick={() => {
                        const p = [...placed];
                        const old = p.indexOf(n);
                        if (old !== -1) p[old] = null;
                        p[slot] = n;
                        setPlaced(p);
                        setRebuildChecked(false);
                        const empty = p.findIndex(
                          (v, i) => v === null && i > slot,
                        );
                        if (empty !== -1) setSlot(empty);
                      }}
                    >
                      {n}
                    </motion.button>
                  ))}
                </div>
                <div className="rebuild-response" role="status">
                  {rebuildChecked
                    ? rebuildCorrect
                      ? "Three families. One complete alphabet."
                      : `Look again: ${groups
                          .filter((g, i) => placed[i] !== g.count)
                          .map((g) => `${g.name} has ${g.count}`)
                          .join("; ")}. Change the counts, then check again.`
                    : "Each count belongs to one family. You can change any choice."}
                </div>
                <div className="journey-actions">
                  <button className="text-button" onClick={() => setStage(0)}>
                    Look at the pattern again
                  </button>
                  {rebuildCorrect && rebuildChecked ? (
                    <button
                      className="primary-button"
                      onClick={() => setStage(2)}
                    >
                      Take it into recall
                    </button>
                  ) : (
                    <button
                      className="primary-button"
                      disabled={placed.some((v) => v === null)}
                      onClick={() => setRebuildChecked(true)}
                    >
                      Check my structure
                    </button>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="recall-stage-top">
                  <p className="journey-kicker">
                    {round === 0
                      ? "RECALL / WITHOUT THE PATTERN IN VIEW"
                      : "RECONNECT / THE SAME IDEA, A NEW ANGLE"}
                  </p>
                  <span className="round-marker">{round + 1} / 2</span>
                </div>
                <h1 className="recall-stem" ref={heading} tabIndex={-1}>
                  {q.stem}
                </h1>
                <p className="journey-description">
                  {round === 0
                    ? "Let the structure do the work."
                    : "Use the idea again, without returning to the lesson."}
                </p>
                <div className="journey-question-grid">
                  <div
                    className="journey-answers"
                    role="group"
                    aria-label="Recall answer options"
                  >
                    {q.options.map((o, i) => (
                      <motion.button
                        key={o}
                        whileTap={{ scale: 0.985 }}
                        className={`journey-answer ${answer === i ? "selected" : ""} ${revealed && i === q.answer ? "right" : ""} ${revealed && i === answer && !correct ? "wrong" : ""}`}
                        aria-pressed={answer === i}
                        disabled={revealed}
                        onClick={() => setAnswer(i)}
                      >
                        <span>{String.fromCharCode(65 + i)}</span>
                        {o}
                        <span className="answer-result">
                          {revealed && i === q.answer
                            ? "✓"
                            : answer === i
                              ? "●"
                              : ""}
                        </span>
                      </motion.button>
                    ))}
                  </div>
                  <div className="confidence-panel">
                    {!revealed ? (
                      <>
                        <ConfidenceDial
                          value={certainty}
                          onChange={setCertainty}
                        />
                        <button
                          className="primary-button"
                          disabled={answer === null || certainty === null}
                          onClick={reveal}
                        >
                          Commit & reveal
                        </button>
                        <p className="certainty-footnote">
                          Confidence is information. It is not extra credit.
                        </p>
                      </>
                    ) : (
                      <motion.div
                        ref={feedback}
                        tabIndex={-1}
                        onAnimationComplete={() =>
                          feedback.current?.focus({ preventScroll: true })
                        }
                        className={`reasoning-panel ${correct ? "right" : "wrong"}`}
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        role="status"
                      >
                        <span className="reasoning-symbol">
                          {correct ? "✳" : "◎"}
                        </span>
                        <p className="journey-kicker">
                          {correct
                            ? "THE CONNECTION HOLDS"
                            : "HERE IS THE MISSING CONNECTION"}
                        </p>
                        <h2>
                          {correct
                            ? "You found the family."
                            : "Keep the families separate."}
                        </h2>
                        {!correct && (
                          <p className="divergence">{q.wrong[answer!]}</p>
                        )}
                        <p>{q.why}</p>
                        <div className="calibration-note">
                          <strong>
                            {certainty}% certain ·{" "}
                            {correct ? "correct" : "incorrect"}
                          </strong>
                          <p>
                            {correct
                              ? certainty! >= 80
                                ? "Your confidence matched this answer. See if it holds from another angle."
                                : "The reasoning is there. Another retrieval can help you trust it."
                              : certainty! >= 80
                                ? "This is a confident error. Revisit the distinction before building speed."
                                : "The uncertainty pointed to a useful gap. Now you know what to revisit."}
                          </p>
                        </div>
                        <button
                          className="primary-button"
                          onClick={
                            round === 0 ? nextRound : () => setDone(true)
                          }
                        >
                          {round === 0
                            ? "Try a different angle"
                            : "See this session’s evidence"}
                        </button>
                      </motion.div>
                    )}
                  </div>
                </div>
              </>
            )}
          </motion.main>
        )}
      </AnimatePresence>
      <footer className="journey-footer">
        <span>Small connections. Stronger recall.</span>
        <span>ONE CONCEPT · LOCAL SESSION · PROGRESS RESETS ON EXIT</span>
      </footer>
      <AnimatePresence>
        {showExit && (
          <motion.div
            className="exit-scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div
              className="exit-card"
              role="alertdialog"
              aria-labelledby="exit-title"
              aria-describedby="exit-detail"
            >
              <h2 id="exit-title">Return to the field?</h2>
              <p id="exit-detail">
                This short session is not saved. You can start it again whenever
                you like.
              </p>
              <div>
                <button
                  autoFocus
                  className="primary-button"
                  onClick={keepLearning}
                >
                  Keep learning
                </button>
                <button className="text-button" onClick={() => onClose()}>
                  Leave session
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
