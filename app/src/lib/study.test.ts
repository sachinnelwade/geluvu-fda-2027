import foundation from "../../public/content/foundation.json";
import { describe, it, expect } from "vitest";
import {
  grade,
  makeAttempt,
  emptyProgress,
  validateProgress,
  validateFoundation,
  validateReviewBank,
  pastPaperQuestions,
  latestAttempts,
  mergeProgress,
  type Question,
} from "./study";
import reviewBank from "../../public/content/review/past-papers.json";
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

describe("past-paper answer keys", () => {
  it("starts empty and accepts a backup written before keys existed", () => {
    expect(emptyProgress().keys).toEqual({});
    const old = { ...emptyProgress() } as Record<string, unknown>;
    delete old.keys;
    expect(validateProgress(old).keys).toEqual({});
  });
  it("keeps a settled answer and a flag", () => {
    const p = {
      ...emptyProgress(),
      keys: {
        "2019_FDA_GK-001": {
          answer: 2,
          at: "2026-12-04T10:00:00.000Z",
          source: "approved",
        },
        "2019_FDA_GK-002": {
          answer: null,
          at: "2026-12-04T10:01:00.000Z",
          source: "flagged",
        },
      },
    };
    const out = validateProgress(p);
    expect(out.keys["2019_FDA_GK-001"].source).toBe("approved");
    expect(out.keys["2019_FDA_GK-002"].answer).toBeNull();
  });
  it("rejects an out-of-range option", () => {
    const p = {
      ...emptyProgress(),
      keys: {
        q: { answer: 9, at: "2026-12-04T10:00:00.000Z", source: "manual" },
      },
    };
    expect(() => validateProgress(p)).toThrow();
  });
  it("rejects a settled answer that has no option", () => {
    const p = {
      ...emptyProgress(),
      keys: {
        q: { answer: null, at: "2026-12-04T10:00:00.000Z", source: "manual" },
      },
    };
    expect(() => validateProgress(p)).toThrow();
  });
  it("rejects an unknown source", () => {
    const p = {
      ...emptyProgress(),
      keys: {
        q: { answer: 1, at: "2026-12-04T10:00:00.000Z", source: "guessed" },
      },
    };
    expect(() => validateProgress(p)).toThrow();
  });
  it("lets the later decision win when a backup is merged", () => {
    const key = (answer: number, at: string) => ({
      q: { answer, at, source: "manual" as const },
    });
    const current = {
      ...emptyProgress(),
      keys: key(1, "2026-12-04T10:00:00.000Z"),
    };
    const older = {
      ...emptyProgress(),
      keys: key(2, "2026-12-01T10:00:00.000Z"),
    };
    const newer = {
      ...emptyProgress(),
      keys: key(3, "2026-12-09T10:00:00.000Z"),
    };
    expect(mergeProgress(current, older).keys.q.answer).toBe(1);
    expect(mergeProgress(current, newer).keys.q.answer).toBe(3);
  });
});

describe("published review bank", () => {
  it("every question carries a stem and exactly four options", () => {
    const bank = validateReviewBank(reviewBank);
    expect(bank.questions.length).toBe(bank.counts.total);
    expect(bank.questions.length).toBeGreaterThan(700);
    for (const q of bank.questions) expect(q.options.length).toBe(4);
  });
  it("uses unique ids so a key cannot settle two questions", () => {
    const bank = validateReviewBank(reviewBank);
    expect(new Set(bank.questions.map((q) => q.id)).size).toBe(
      bank.questions.length,
    );
  });
  it("ships no answers of its own", () => {
    const bank = validateReviewBank(reviewBank);
    for (const q of bank.questions)
      expect(q.proposal?.status).not.toBe("verified");
  });
  it("rejects a malformed bank", () => {
    expect(() => validateReviewBank({ schemaVersion: 1 })).toThrow();
    expect(() =>
      validateReviewBank({
        schemaVersion: 1,
        questions: [{ id: "a", stem: "s", options: ["one", "two"] }],
      }),
    ).toThrow();
  });
});

describe("past papers entering practice", () => {
  const bank = {
    schemaVersion: 1,
    counts: { total: 3, withProposal: 1, awaitingProposal: 2 },
    reviewNote: "",
    questions: [
      {
        id: "P-1",
        paper: "2019_FDA_GK",
        subject: "gk",
        topic: "Polity",
        stem: "Keyed by hand",
        options: ["w", "x", "y", "z"],
        proposal: null,
      },
      {
        id: "P-2",
        paper: "2019_FDA_GK",
        subject: "gk",
        topic: "Polity",
        stem: "Approved proposal",
        options: ["w", "x", "y", "z"],
        proposal: {
          answerIndex: 2,
          confidence: "high",
          reasoning: "Because y.",
          status: "ai-proposed",
        },
      },
      {
        id: "P-3",
        paper: "2019_FDA_GK",
        subject: "gk",
        topic: "Polity",
        stem: "Never settled",
        options: ["w", "x", "y", "z"],
        proposal: null,
      },
    ],
  };
  const at = "2026-12-04T10:00:00.000Z";
  it("includes only questions that were settled", () => {
    const out = pastPaperQuestions(bank, {
      "P-1": { answer: 1, at, source: "manual" },
    });
    expect(out.map((q) => q.stem)).toEqual(["Keyed by hand"]);
  });
  it("excludes a flagged question", () => {
    const out = pastPaperQuestions(bank, {
      "P-1": { answer: null, at, source: "flagged" },
    });
    expect(out).toEqual([]);
  });
  it("uses the settled option as the correct answer", () => {
    const out = pastPaperQuestions(bank, {
      "P-1": { answer: 3, at, source: "manual" },
    });
    expect(out[0].correctIndex).toBe(3);
    expect(out[0].options[out[0].correctIndex]).toBe("z");
  });
  it("marks a self-keyed question as having no official key", () => {
    const out = pastPaperQuestions(bank, {
      "P-1": { answer: 0, at, source: "manual" },
    });
    expect(out[0].reviewStatus).toBe("self-keyed");
    expect(out[0].explanation).toContain("no official key");
  });
  it("carries the reasoning when a proposal was approved", () => {
    const out = pastPaperQuestions(bank, {
      "P-2": { answer: 2, at, source: "approved" },
    });
    expect(out[0].reviewStatus).toBe("approved-proposal");
    expect(out[0].explanation).toContain("Because y.");
  });
  it("does not credit the proposal when a different option was chosen", () => {
    const out = pastPaperQuestions(bank, {
      "P-2": { answer: 0, at, source: "approved" },
    });
    expect(out[0].reviewStatus).toBe("self-keyed");
  });
  it("names the paper so a drill shows where a question came from", () => {
    const out = pastPaperQuestions(bank, {
      "P-1": { answer: 0, at, source: "manual" },
    });
    expect(out[0].source).toBe("Past paper · 2019 FDA GK");
  });
  it("cannot collide with foundation question ids", () => {
    const out = pastPaperQuestions(bank, {
      "P-1": { answer: 0, at, source: "manual" },
    });
    expect(out[0].id.startsWith("pp-")).toBe(true);
  });
});
