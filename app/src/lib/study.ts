export type Question = {
  id: string;
  lessonId: string;
  subject: string;
  topic: string;
  stem: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  source: string;
  reviewStatus: string;
};
export type Lesson = {
  id: string;
  subject: string;
  topic: string;
  title: string;
  subtitle: string;
  minutes: number;
  sections: { heading: string; body: string }[];
  source: string;
  questionIds: string[];
};
export type Foundation = {
  schemaVersion: number;
  version: string;
  lessons: Lesson[];
  questions: Question[];
};
export type Choice = number | null | "blank";
export type Attempt = {
  id: string;
  questionId: string;
  lessonId: string;
  subject: string;
  choice: Choice;
  correct: boolean;
  confidence: number;
  at: string;
  dueAt: string;
  streak: number;
};
export type Session = {
  id: string;
  at: string;
  mode: string;
  total: number;
  correct: number;
  wrong: number;
  skipped: number;
  blank: number;
  score: number;
};
export type Progress = {
  version: 1;
  completed: Record<string, string>;
  bookmarks: string[];
  attempts: Attempt[];
  sessions: Session[];
  settings: { target: number; dailyMinutes: number; motion: boolean };
  updatedAt: string;
};
export const STORAGE_KEY = "geluvu.study.v1";
export const emptyProgress = (): Progress => ({
  version: 1,
  completed: {},
  bookmarks: [],
  attempts: [],
  sessions: [],
  settings: { target: 190, dailyMinutes: 90, motion: true },
  updatedAt: new Date().toISOString(),
});
export function grade(questions: Question[], choices: Record<string, Choice>) {
  let correct = 0,
    wrong = 0,
    skipped = 0,
    blank = 0;
  for (const q of questions) {
    const c = choices[q.id];
    if (c === undefined || c === "blank") blank++;
    else if (c === null) skipped++;
    else if (c === q.correctIndex) correct++;
    else wrong++;
  }
  return {
    total: questions.length,
    correct,
    wrong,
    skipped,
    blank,
    score: correct - 0.25 * (wrong + blank),
  };
}
export function makeAttempt(
  q: Question,
  choice: Choice,
  confidence: number,
  previous: Attempt[],
  now = new Date(),
): Attempt {
  const last = [...previous].reverse().find((a) => a.questionId === q.id);
  const correct = choice === q.correctIndex;
  const streak = correct ? (last?.streak || 0) + 1 : 0;
  const days = [1, 3, 7, 14, 30][Math.min(Math.max(0, streak - 1), 4)];
  const delay = correct ? days * 86400000 : 10 * 60000;
  return {
    id: crypto.randomUUID(),
    questionId: q.id,
    lessonId: q.lessonId,
    subject: q.subject,
    choice,
    correct,
    confidence,
    at: now.toISOString(),
    dueAt: new Date(now.getTime() + delay).toISOString(),
    streak,
  };
}
export function latestAttempts(attempts: Attempt[]) {
  const map = new Map<string, Attempt>();
  for (const a of attempts) map.set(a.questionId, a);
  return [...map.values()];
}
export function validateFoundation(value: unknown): Foundation {
  const d = value as Foundation;
  if (
    !d ||
    d.schemaVersion !== 1 ||
    !Array.isArray(d.lessons) ||
    !Array.isArray(d.questions)
  )
    throw new Error("Invalid curriculum.");
  const ids = new Set<string>();
  for (const q of d.questions) {
    if (
      !q.id ||
      ids.has(q.id) ||
      !Array.isArray(q.options) ||
      q.options.length !== 4 ||
      new Set(q.options).size !== 4 ||
      !Number.isInteger(q.correctIndex) ||
      q.correctIndex < 0 ||
      q.correctIndex > 3 ||
      !q.explanation ||
      typeof q.stem !== "string" ||
      !q.stem.trim() ||
      !q.options.every((o) => typeof o === "string" && o.trim()) ||
      q.reviewStatus !== "authored-foundation"
    )
      throw new Error("Invalid question bundle.");
    ids.add(q.id);
  }
  for (const l of d.lessons)
    if (
      !l.id ||
      !Array.isArray(l.sections) ||
      !l.sections.length ||
      !l.questionIds.every((id) => ids.has(id))
    )
      throw new Error("Invalid lesson.");
  return d;
}
export function validateProgress(value: unknown): Progress {
  const d = value as Progress;
  const stamp = (v: unknown) =>
    typeof v === "string" && Number.isFinite(Date.parse(v));
  if (
    !d ||
    d.version !== 1 ||
    !d.completed ||
    typeof d.completed !== "object" ||
    Array.isArray(d.completed) ||
    !Object.values(d.completed).every(stamp) ||
    !Array.isArray(d.bookmarks) ||
    !d.bookmarks.every((x) => typeof x === "string") ||
    !Array.isArray(d.attempts) ||
    !Array.isArray(d.sessions) ||
    !d.settings ||
    !Number.isFinite(d.settings.target) ||
    d.settings.target < 1 ||
    d.settings.target > 200 ||
    !Number.isFinite(d.settings.dailyMinutes) ||
    d.settings.dailyMinutes < 10 ||
    d.settings.dailyMinutes > 720 ||
    typeof d.settings.motion !== "boolean"
  )
    throw new Error("This is not a valid Geluvu backup.");
  for (const a of d.attempts)
    if (
      !a ||
      typeof a.id !== "string" ||
      typeof a.questionId !== "string" ||
      typeof a.lessonId !== "string" ||
      typeof a.subject !== "string" ||
      !stamp(a.at) ||
      !stamp(a.dueAt) ||
      typeof a.correct !== "boolean" ||
      !Number.isInteger(a.streak) ||
      a.streak < 0 ||
      !Number.isFinite(a.confidence) ||
      a.confidence < 0 ||
      a.confidence > 100 ||
      !(
        a.choice === null ||
        a.choice === "blank" ||
        (Number.isInteger(a.choice) &&
          Number(a.choice) >= 0 &&
          Number(a.choice) <= 3)
      )
    )
      throw new Error("Invalid attempt history.");
  for (const s of d.sessions)
    if (
      !s ||
      typeof s.id !== "string" ||
      !stamp(s.at) ||
      !Number.isInteger(s.total) ||
      s.total < 0 ||
      ![s.correct, s.wrong, s.skipped, s.blank].every(
        (n) => Number.isInteger(n) && n >= 0,
      ) ||
      s.correct + s.wrong + s.skipped + s.blank !== s.total ||
      s.score !== s.correct - 0.25 * (s.wrong + s.blank)
    )
      throw new Error("Invalid session history.");
  return {
    ...d,
    updatedAt: stamp(d.updatedAt) ? d.updatedAt : new Date().toISOString(),
  };
}

export function mergeProgress(current: Progress, backup: Progress): Progress {
  const imported = validateProgress(backup);
  const completed = { ...current.completed };
  for (const [id, at] of Object.entries(imported.completed))
    if (!completed[id] || Date.parse(at) > Date.parse(completed[id]))
      completed[id] = at;
  const unique = <T extends { id: string; at: string }>(
    incoming: T[],
    existing: T[],
  ) =>
    [
      ...new Map([...incoming, ...existing].map((x) => [x.id, x])).values(),
    ].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  return {
    ...current,
    completed,
    bookmarks: [...new Set([...current.bookmarks, ...imported.bookmarks])],
    attempts: unique(imported.attempts, current.attempts),
    sessions: unique(imported.sessions, current.sessions),
  };
}
