import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  AnimatePresence,
  motion,
  MotionConfig,
  useReducedMotion,
} from "motion/react";
import { subjects } from "./data";
import { Icon } from "./components/Icon";
import { LivingField } from "./components/LivingField";
import { RecallRoom } from "./components/RecallRoom";
import { CurrentAffairs } from "./components/CurrentAffairs";
import { StudyJourney } from "./components/StudyJourney";
import { FocusTimer } from "./components/FocusTimer";

function AnimatedTarget({ value }: { value: number }) {
  return (
    <AnimatePresence mode="popLayout">
      <motion.span
        key={value}
        initial={{ y: 15, opacity: 0, filter: "blur(4px)" }}
        animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
        exit={{ y: -15, opacity: 0 }}
        transition={{ type: "spring", stiffness: 150, damping: 22 }}
      >
        {value}
      </motion.span>
    </AnimatePresence>
  );
}
export default function App() {
  const [learning, setLearning] = useState(false);
  const [evidence, setEvidence] = useState<{
    correct: number;
    total: number;
    confidentErrors: number;
  } | null>(null);
  const entryButton = useRef<HTMLButtonElement>(null);
  const [active, setActive] = useState(0),
    [quiet, setQuiet] = useState(false),
    [paused, setPaused] = useState(false),
    [session] = useState(0),
    [pulse, setPulse] = useState(0);
  const reduced = useReducedMotion();
  const practice = useRef<HTMLElement>(null);
  const still = paused || !!reduced;
  useEffect(() => {
    document.body.classList.toggle("quiet-mode", quiet);
    return () => document.body.classList.remove("quiet-mode");
  }, [quiet]);
  const start = () => {
    setActive(0);
    setLearning(true);
  };
  return (
    <MotionConfig reducedMotion={still ? "always" : "user"}>
      <div
        className={still ? "motion-paused" : ""}
        style={{ "--accent": subjects[active].color } as CSSProperties}
      >
        <aside inert={learning} className="rail" aria-label="Page sections">
          <a className="brand-symbol" href="#top" aria-label="Geluvu home">
            <span />
            <span />
            <span />
          </a>
          <div className="rail-links">
            <a className="rail-link current" href="#top" aria-label="Today">
              <Icon name="home" />
            </a>
            <a className="rail-link" href="#field" aria-label="Target map">
              <Icon name="map" />
            </a>
            <a className="rail-link" href="#practice" aria-label="Practice">
              <Icon name="book" />
            </a>
          </div>
          <span className="rail-word" lang="kn">
            ಗೆಲುವು
          </span>
          <div className="avatar" title="Sachin's workspace">
            S
          </div>
        </aside>
        <div inert={learning} className="workspace" id="top">
          <motion.header
            className="header"
            initial={{ opacity: 0, y: -15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
          >
            <a className="wordmark" href="#top">
              geluvu<span>ಗೆಲುವು</span>
            </a>
            <span className="edition">A practice in becoming.</span>
            <div className="header-end">
              <button
                aria-label={
                  reduced
                    ? "Reduced motion enabled by your system"
                    : paused
                      ? "Resume motion"
                      : "Pause motion"
                }
                className="motion-toggle"
                aria-pressed={paused}
                onClick={() => setPaused((v) => !v)}
              >
                <Icon name={still ? "play" : "pause"} />
                <span>
                  {reduced
                    ? "Reduced motion"
                    : paused
                      ? "Resume motion"
                      : "Pause motion"}
                </span>
              </button>
              <button
                className="quiet-button"
                aria-pressed={quiet}
                onClick={() => {
                  setQuiet((v) => !v);
                  if (!quiet)
                    setTimeout(
                      () =>
                        practice.current?.scrollIntoView({
                          behavior: "smooth",
                          block: "start",
                        }),
                      100,
                    );
                }}
              >
                <Icon name="spark" />
                <span>{quiet ? "Leave quiet mode" : "Quiet mode"}</span>
              </button>
            </div>
          </motion.header>
          <main>
            <div className="page-meta">
              <span>
                <span className="live-mark" />
                YOUR PERSONAL STUDY SPACE
              </span>
              <span>
                FDA 2027 <span className="meta-divider">/</span> Aiming higher,
                every day
              </span>
            </div>
            <section className="hero" aria-labelledby="hero-title">
              <div className="hero-copy">
                <motion.p
                  className="eyebrow"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.15 }}
                >
                  THE DISTANCE IS LEARNABLE.
                </motion.p>
                <h1 id="hero-title">
                  <span className="word-reveal">
                    <motion.span
                      initial={{ y: "110%" }}
                      animate={{ y: 0 }}
                      transition={{
                        duration: 0.9,
                        ease: [0.22, 1, 0.36, 1],
                        delay: 0.1,
                      }}
                    >
                      Make it
                    </motion.span>
                  </span>
                  <span className="word-reveal">
                    <motion.em
                      initial={{ y: "110%", rotate: 4 }}
                      animate={{ y: 0, rotate: 0 }}
                      transition={{
                        duration: 1,
                        ease: [0.22, 1, 0.36, 1],
                        delay: 0.25,
                      }}
                    >
                      second nature.
                    </motion.em>
                  </span>
                </h1>
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.7, delay: 0.55 }}
                >
                  <p className="hero-description">
                    Not just something you know.
                    <br />
                    Something you can call on, under pressure.
                  </p>
                  <div className="session-action">
                    <motion.button
                      whileHover={{ scale: 1.025 }}
                      whileTap={{ scale: 0.96 }}
                      className="primary-button"
                      ref={entryButton}
                      onClick={start}
                    >
                      <Icon name="spark" />
                      {evidence
                        ? "Revisit the Kannada experience"
                        : "Enter the Kannada experience"}
                      <span className="button-glint" />
                    </motion.button>
                    <span>
                      {evidence
                        ? `ವರ್ಣಮಾಲೆ explored · ${evidence.correct}/${evidence.total} recall answers correct this session`
                        : "One concept. Four connected moments."}
                    </span>
                  </div>
                  <div className="hero-footnote">
                    <span className="tiny-line" />
                    <p>
                      Build certainty.
                      <br />
                      Let the score follow the work.
                    </p>
                  </div>
                </motion.div>
              </div>
              <motion.div
                className="goal-field"
                id="field"
                initial={{ opacity: 0, scale: 0.8, filter: "blur(15px)" }}
                animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                transition={{ duration: 1.5, delay: 0.15 }}
              >
                <LivingField subject={active} paused={paused || learning} />
              </motion.div>
            </section>
            <section className="subjects" aria-label="Explore subject targets">
              <div className="subject-intro">
                <span className="eyebrow">ONE DESTINATION.</span>
                <p>Four ways in.</p>
              </div>
              {subjects.map((s, i) => (
                <motion.button
                  key={s.name}
                  className={`subject ${active === i ? "active" : ""}`}
                  data-subject={i}
                  aria-pressed={active === i}
                  style={{ "--subject-color": s.color } as CSSProperties}
                  onClick={() => setActive(i)}
                  whileHover={{ backgroundColor: "#222629" }}
                  whileTap={{ scale: 0.98 }}
                >
                  {active === i && (
                    <motion.span
                      className="subject-backdrop"
                      layoutId="subject-surface"
                      transition={{
                        type: "spring",
                        stiffness: 200,
                        damping: 25,
                      }}
                    />
                  )}
                  <span className="subject-top">
                    <motion.span
                      className="subject-mark"
                      animate={
                        active === i && !still
                          ? { rotate: [0, 6, -6, 0] }
                          : { rotate: 0 }
                      }
                      transition={{
                        duration: 5,
                        repeat: Infinity,
                        repeatDelay: 1,
                      }}
                    >
                      {["ಅ", "◎", "Aa", "⌘"][i]}
                    </motion.span>
                    <span className="subject-target">
                      <AnimatedTarget value={s.target} />
                      <span> / {s.total}</span>
                    </span>
                  </span>
                  <span className="subject-name">{s.name}</span>
                  <span className="subject-sub">
                    <span lang="kn">{s.kn}</span>
                    <span>Target</span>
                  </span>
                  {active === i && (
                    <motion.span
                      className="subject-line"
                      layoutId="subject-underline"
                      style={{ background: s.color, transform: "none" }}
                      transition={{
                        type: "spring",
                        stiffness: 200,
                        damping: 25,
                      }}
                    />
                  )}
                </motion.button>
              ))}
            </section>
            <div className="learning-current" aria-hidden="true">
              <div>
                {Array.from({ length: 4 }, (_, i) => (
                  <span key={i}>
                    UNDERSTAND <i>✳</i> RECALL <i>✳</i> CONNECT <i>✳</i> RETURN{" "}
                    <i>✳</i>
                  </span>
                ))}
              </div>
            </div>
            <div className="section-divider">
              <span>THE WORK, TODAY</span>
              <span>
                Proposed targets · illustrative practice · no saved progress
              </span>
            </div>
            <motion.section
              className="work-grid"
              id="practice"
              ref={practice}
              initial={{ opacity: 0, y: 25 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.1 }}
              transition={{ duration: 0.7 }}
            >
              <FocusTimer subject={active} session={session} />
              <AnimatePresence mode="wait">
                <motion.div
                  className="recall-wrapper"
                  key={active}
                  initial={{ opacity: 0, x: 18 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -18 }}
                  transition={{ duration: 0.25 }}
                >
                  <RecallRoom
                    subject={active}
                    onConnect={() => setPulse((p) => p + 1)}
                  />
                </motion.div>
              </AnimatePresence>
            </motion.section>
            <AnimatePresence>
              {pulse > 0 && (
                <motion.div
                  key={pulse}
                  className="connection-bloom"
                  initial={{ opacity: 0.35, scale: 0 }}
                  animate={{ opacity: 0, scale: 4 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1.4 }}
                  onAnimationComplete={() => setPulse(0)}
                  aria-hidden="true"
                />
              )}
            </AnimatePresence>
            <CurrentAffairs />
            <footer>
              <span className="footer-note">
                A little less unfamiliar. Every day.
              </span>
              <span>
                GELUVU <span className="footer-cross">✳</span> REACT DESIGN
                STUDY · SESSION RESETS ON REFRESH
              </span>
            </footer>
          </main>
        </div>
        <AnimatePresence>
          {learning && (
            <StudyJourney
              onClose={(result) => {
                if (result) {
                  setEvidence(result);
                  setPaused(true);
                }
                setLearning(false);
                requestAnimationFrame(() =>
                  entryButton.current?.focus({ preventScroll: true }),
                );
              }}
              paused={still}
            />
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
