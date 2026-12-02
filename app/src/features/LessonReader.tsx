import { motion } from "motion/react";
import { useDialog } from "../lib/useDialog";
import type { Lesson } from "../lib/study";
export function LessonReader({
  lesson,
  complete,
  saved,
  onClose,
  onComplete,
  onBookmark,
  onPractice,
}: {
  lesson: Lesson;
  complete: boolean;
  saved: boolean;
  onClose: () => void;
  onComplete: () => void;
  onBookmark: () => void;
  onPractice: () => void;
}) {
  const panel = useDialog(onClose);
  return (
    <motion.div
      className="study-journey"
      role="dialog"
      aria-modal="true"
      aria-label={lesson.title}
      tabIndex={-1}
      ref={panel}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      <header className="journey-header">
        <span className="journey-brand">
          geluvu<span>{lesson.subject}</span>
        </span>
        <button className="journey-close" onClick={onClose}>
          Back to library
        </button>
      </header>
      <main className="reading-body">
        <p className="journey-kicker">
          {lesson.subject.toUpperCase()} / {lesson.topic.toUpperCase()} /{" "}
          {lesson.minutes} MIN
        </p>
        <h1>{lesson.title}</h1>
        <p className="reading-lead">{lesson.subtitle}</p>
        {lesson.sections.map((s, i) => (
          <motion.section
            key={s.heading}
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <span className="reading-number">
              {String(i + 1).padStart(2, "0")}
            </span>
            <h2>{s.heading}</h2>
            <p>{s.body}</p>
          </motion.section>
        ))}
        <p className="lesson-source">{lesson.source}</p>
        <div className="reading-actions">
          <button className="secondary-button" onClick={onBookmark}>
            {saved ? "Saved to your library" : "Save lesson"}
          </button>
          <button
            className="secondary-button"
            disabled={complete}
            onClick={onComplete}
          >
            {complete ? "Marked as studied" : "Mark as studied"}
          </button>
          <button className="primary-button" onClick={onPractice}>
            Recall this lesson
          </button>
        </div>
        <p className="sub-copy">
          Studied means you read the lesson. Repeated recall is a separate
          measure.
        </p>
      </main>
    </motion.div>
  );
}
