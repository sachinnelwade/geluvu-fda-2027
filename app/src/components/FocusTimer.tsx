import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { subjects } from "../data";
import { Icon } from "./Icon";
export function FocusTimer({
  subject,
  session,
}: {
  subject: number;
  session: number;
}) {
  const [remaining, setRemaining] = useState(1500),
    [running, setRunning] = useState(false);
  const deadline = useRef(0),
    remainingRef = useRef(1500);
  useEffect(() => {
    remainingRef.current = remaining;
  }, [remaining]);
  useEffect(() => {
    if (session > 0) {
      deadline.current = Date.now() + remainingRef.current * 1000;
      setRunning(true);
    }
  }, [session]);
  useEffect(() => {
    if (!running) return;
    const interval = setInterval(() => {
      const left = Math.max(
        0,
        Math.ceil((deadline.current - Date.now()) / 1000),
      );
      setRemaining(left);
      if (left === 0) setRunning(false);
    }, 200);
    return () => clearInterval(interval);
  }, [running]);
  const toggle = () => {
    if (!running) {
      const left = remaining || 1500;
      setRemaining(left);
      deadline.current = Date.now() + left * 1000;
    }
    setRunning((v) => !v);
  };
  return (
    <div className="session-panel">
      <div className="panel-heading">
        <span className="eyebrow">A SMALL, COMPLETE SESSION</span>
        <span className={`time-display ${running ? "running" : ""}`}>
          <Icon name="clock" />
          <span>
            {String(Math.floor(remaining / 60)).padStart(2, "0")}:
            {String(remaining % 60).padStart(2, "0")}
          </span>
        </span>
      </div>
      <AnimatePresence mode="wait">
        <motion.div
          key={subject}
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.25 }}
        >
          <h2>{subjects[subject].topic}</h2>
          <p className="session-description">{subjects[subject].detail}</p>
        </motion.div>
      </AnimatePresence>
      <ol className="session-steps">
        {[
          ["◌", "Find the pattern", "One idea, understood clearly.", "5 min"],
          [
            "✳",
            "Recall without looking",
            "A question. A moment of honesty.",
            "15 min",
          ],
          [
            "⊙",
            "Close the loop",
            "Keep the reason, not just the answer.",
            "5 min",
          ],
        ].map((step, i) => (
          <motion.li
            className={`step ${i === 0 ? "active" : ""}`}
            key={step[1]}
            initial={{ opacity: 0, x: -15 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.12 }}
          >
            <motion.span
              className="step-symbol"
              animate={running && i === 0 ? { rotate: 360 } : undefined}
              transition={{ duration: 18, repeat: Infinity, ease: "linear" }}
            >
              {step[0]}
            </motion.span>
            <div>
              <strong>{step[1]}</strong>
              <span>{step[2]}</span>
            </div>
            <span className="step-time">{step[3]}</span>
          </motion.li>
        ))}
      </ol>
      <div className="timer-track">
        <motion.span
          animate={{ width: `${(1 - remaining / 1500) * 100}%` }}
          transition={{ duration: 0.3 }}
        />
      </div>
      <div className="session-controls">
        <button className="text-button" onClick={toggle}>
          {running
            ? "Pause timer"
            : remaining === 1500
              ? "Start timer"
              : remaining === 0
                ? "Start again"
                : "Resume timer"}
        </button>
        <button
          className="text-button subtle"
          onClick={() => {
            setRunning(false);
            setRemaining(1500);
          }}
        >
          Reset
        </button>
        <span role="status">
          {running
            ? "Just this moment. Just this question."
            : remaining === 0
              ? "Session complete. Take a breath."
              : "At your pace."}
        </span>
      </div>
    </div>
  );
}
