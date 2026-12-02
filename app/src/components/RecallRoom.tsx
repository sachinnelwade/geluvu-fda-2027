import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { subjects } from "../data";

export function RecallRoom({
  subject,
  onConnect,
}: {
  subject: number;
  onConnect: () => void;
}) {
  const s = subjects[subject];
  const [selected, setSelected] = useState<number | null>(null);
  const [confidence, setConfidence] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  return (
    <motion.div className="recall-panel" layout>
      <div className="panel-heading">
        <span className="eyebrow">THE RECALL ROOM</span>
        <span className="sample-tag">SAMPLE QUESTION</span>
      </div>
      <motion.div
        initial={{ opacity: 0, y: 14, filter: "blur(5px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        exit={{ opacity: 0, y: -12 }}
        transition={{ duration: 0.4 }}
      >
        <h2 className="question-title">{s.question}</h2>
        <p className="question-source">{s.source}</p>
        <div className="answers" role="group" aria-label="Answer options">
          {s.options.map((o, i) => (
            <motion.button
              key={o}
              whileHover={!checked ? { y: -2 } : undefined}
              whileTap={{ scale: 0.97 }}
              className={`answer ${selected === i ? "selected" : ""} ${checked && i === s.correct ? "correct" : ""} ${checked && selected === i && selected !== s.correct ? "incorrect" : ""}`}
              aria-pressed={selected === i}
              disabled={checked}
              onClick={() => setSelected(i)}
            >
              <span className="answer-letter">
                {String.fromCharCode(65 + i)}
              </span>
              <span>{o}</span>
              <span className="answer-end">
                {checked && i === s.correct ? "✓" : selected === i ? "●" : ""}
              </span>
              {selected === i && (
                <motion.span
                  layoutId={`answer-indicator-${subject}`}
                  className="answer-indicator"
                  transition={{ type: "spring", stiffness: 350, damping: 30 }}
                />
              )}
            </motion.button>
          ))}
        </div>
        <div className="confidence-row">
          <span>How certain are you?</span>
          <div
            className="confidence-choices"
            role="group"
            aria-label="Confidence"
          >
            {["Exploring", "Fairly sure", "Certain"].map((c) => (
              <button
                key={c}
                className={confidence === c ? "chosen" : ""}
                aria-pressed={confidence === c}
                disabled={checked}
                onClick={() => setConfidence(c)}
              >
                {confidence === c && (
                  <motion.span
                    className="confidence-active"
                    layoutId={`confidence-${subject}`}
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  />
                )}
                <span>{c}</span>
              </button>
            ))}
          </div>
        </div>
        <AnimatePresence initial={false} mode="wait">
          {checked ? (
            <motion.div
              key="feedback"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.35 }}
            >
              <div
                className={`feedback ${selected === s.correct ? "success" : "review"}`}
                role="status"
              >
                <motion.span
                  className="feedback-seal"
                  initial={{ scale: 0, rotate: -90 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: "spring", delay: 0.15 }}
                >
                  {selected === s.correct ? "✳" : "◎"}
                </motion.span>
                <strong>
                  {selected === s.correct
                    ? "A connection made."
                    : "A useful thing to discover."}
                </strong>
                <p>{s.explanation}</p>
                <span>
                  {selected !== s.correct && confidence === "Certain"
                    ? "You felt certain. Give this concept another look before moving on."
                    : selected === s.correct && confidence === "Exploring"
                      ? "Correct, even with uncertainty. Revisit it to build confidence."
                      : "Notice the reason. That is what you want to remember."}
                </span>
              </div>
              <button
                className="text-button try-again"
                onClick={() => {
                  setSelected(null);
                  setConfidence(null);
                  setChecked(false);
                }}
              >
                Try this question again
              </button>
            </motion.div>
          ) : (
            <motion.div key="check" className="check-row" exit={{ opacity: 0 }}>
              <span>Choose an answer and your confidence.</span>
              <motion.button
                className="check-button"
                disabled={selected === null || !confidence}
                whileTap={{ scale: 0.96 }}
                onClick={() => {
                  setChecked(true);
                  onConnect();
                }}
              >
                Reveal the reasoning
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}
