import foundation from "../../public/content/foundation.json";
import { describe, it, expect } from "vitest";
import {
  grade,
  makeAttempt,
  emptyProgress,
  validateProgress,
  validateFoundation,
  latestAttempts,
  mergeProgress,
  type Question,
} from "./study";
const q = {
  id: "q",
  lessonId: "l",
  subject: "computer",
  topic: "core",
  stem: "Test",
  options: ["a", "b", "c", "d"],
  correctIndex: 1,
  explanation: "b",
  source: "Authored",
  reviewStatus: "authored-foundation",
} as Question;
describe("exam scoring", () => {
  it("distinguishes wrong, explicit fifth-bubble skip, and blank", () => {
    expect(grade([q], { q: 1 }).score).toBe(1);
    expect(grade([q], { q: 0 }).score).toBe(-0.25);
    expect(grade([q], { q: null }).score).toBe(0);
    expect(grade([q], {}).score).toBe(-0.25);
  });
  it("counts all categories in a mixed paper", () => {
    const qs = [0, 1, 2, 3].map((i) => ({ ...q, id: String(i) }));
    expect(grade(qs, { "0": 1, "1": 0, "2": null })).toEqual({
      total: 4,
      correct: 1,
      wrong: 1,
      skipped: 1,
      blank: 1,
      score: 0.5,
    });
  });
});
describe("revision and persistence", () => {
  it("returns mistakes after ten minutes", () => {
    const now = new Date("2026-12-02T09:00:00Z");
    expect(makeAttempt(q, 0, 95, [], now).dueAt).toBe(
      "2026-12-02T09:10:00.000Z",
    );
  });
  it("increases the interval after consecutive correct retrievals", () => {
    const now = new Date("2026-12-02T09:00:00Z");
    const a = makeAttempt(q, 1, 95, [], now);
    expect(a.streak).toBe(1);
    expect(makeAttempt(q, 1, 95, [a], now).dueAt).toBe(
      "2026-12-05T09:00:00.000Z",
    );
  });
  it("resets the interval after an error", () => {
    const a = makeAttempt(q, 1, 95, []);
    expect(makeAttempt(q, 0, 95, [a]).streak).toBe(0);
  });
  it("uses the latest answer per question for revision", () => {
    const a = makeAttempt(q, 0, 95, []),
      b = makeAttempt(q, 1, 80, [a]);
    expect(latestAttempts([a, b])).toEqual([b]);
  });
  it("accepts an empty valid backup", () =>
    expect(validateProgress(emptyProgress()).version).toBe(1));
  it("rejects corrupt dates and scores before import", () => {
    const p = emptyProgress();
    p.completed.x = "bad";
    expect(() => validateProgress(p)).toThrow();
  });
  it("rejects invalid answer indexes in content", () => {
    expect(() =>
      validateFoundation({
        schemaVersion: 1,
        lessons: [],
        questions: [{ ...q, correctIndex: 9 }],
      }),
    ).toThrow();
  });
});

describe("backup merging", () => {
  it("keeps a more recent completion from the current device", () => {
    const a = emptyProgress(),
      b = emptyProgress();
    a.completed.l = "2026-12-02T10:00:00Z";
    b.completed.l = "2026-12-01T10:00:00Z";
    expect(mergeProgress(a, b).completed.l).toBe(a.completed.l);
  });
  it("does not duplicate attempts when a backup is imported twice", () => {
    const a = emptyProgress(),
      b = emptyProgress();
    b.attempts = [makeAttempt(q, 1, 90, [])];
    const once = mergeProgress(a, b);
    expect(mergeProgress(once, b).attempts.length).toBe(1);
  });
  it("keeps the current device settings while merging saved items", () => {
    const a = emptyProgress(),
      b = emptyProgress();
    a.settings.dailyMinutes = 60;
    b.settings.dailyMinutes = 180;
    a.bookmarks = ["l:a"];
    b.bookmarks = ["l:a", "q:b"];
    const merged = mergeProgress(a, b);
    expect(merged.settings.dailyMinutes).toBe(60);
    expect(merged.bookmarks).toEqual(["l:a", "q:b"]);
  });
  it("rejects an impossible saved session score", () => {
    const p = emptyProgress();
    p.sessions = [
      {
        id: "s",
        at: new Date().toISOString(),
        mode: "practice",
        total: 2,
        correct: 1,
        wrong: 1,
        skipped: 0,
        blank: 0,
        score: 2,
      },
    ];
    expect(() => validateProgress(p)).toThrow();
  });
});

describe("published foundation curriculum", () => {
  it("loads ten lessons and forty valid, uniquely linked questions", () => {
    const f = validateFoundation(foundation);
    expect(f.lessons.length).toBe(10);
    expect(f.questions.length).toBe(40);
    expect(new Set(f.lessons.map((l) => l.id)).size).toBe(10);
    for (const l of f.lessons)
      for (const id of l.questionIds)
        expect(f.questions.find((q) => q.id === id)?.lessonId).toBe(l.id);
  });
  it("retains the correct answer after option rotation", () => {
    const f = validateFoundation(foundation);
    const cpu = f.questions.find((q) => q.id === "computer-core-q1")!;
    expect(cpu.options[cpu.correctIndex]).toBe("Central Processing Unit");
    const article = f.questions.find((q) => q.id === "english-articles-q2")!;
    expect(article.options[article.correctIndex]).toBe("a university");
  });
});
