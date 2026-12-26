import {
  type CreateExamAttemptRequest,
  examAttemptsResponseSchema,
  examPaperQuestionsResponseSchema,
  examPapersResponseSchema,
} from "@ie307/contracts";
import type { ConfigService } from "@nestjs/config";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createDrizzleConfig } from "../config/database.config.js";
import type { Database } from "../db/relations.js";
import { users } from "../db/schema.js";
import { ExamService } from "./exam.service.js";

let db: Database;
let service: ExamService;
let userId: number;
let userCount = 0;

async function addUser() {
  userCount += 1;
  const [user] = await db
    .insert(users)
    .values({ email: `exam${userCount}@example.com`, name: "JLPT Learner" })
    .returning({ id: users.id });
  return user.id;
}

beforeAll(async () => {
  const config = {
    getOrThrow: () => "pglite://memory",
  } as unknown as ConfigService;
  const options = await createDrizzleConfig(config);
  if (!("db" in options)) throw new Error("Expected an embedded database");
  db = options.db as unknown as Database;
  service = new ExamService(db);
  await service.onModuleInit();
}, 60_000);

beforeEach(async () => {
  userId = await addUser();
});

describe("JLPT N5 real exam bank in DB", () => {
  it("seeds real N5 papers by year and counts every section accurately", async () => {
    const res = examPapersResponseSchema.parse(
      await service.getPapersByLevel("N5"),
    );

    expect(res.papers.length).toBeGreaterThanOrEqual(3);
    const ids = res.papers.map((p) => p.id);
    expect(ids).toContain("n5-2010");
    expect(ids).toContain("n5-2012-12");
    expect(ids).toContain("n5-open-jlpt");
    expect(res.totalQuestions).toBeGreaterThanOrEqual(230);
    expect(res.sectionCounts.vocab).toBeGreaterThan(100);
    expect(res.sectionCounts.grammar).toBeGreaterThan(80);
    expect(res.sectionCounts.reading).toBeGreaterThan(20);
    expect(res.sectionCounts.listening).toBeGreaterThan(10);
  });

  it("loads ordered questions for a specific past exam year (N5 12/2012)", async () => {
    const res = examPaperQuestionsResponseSchema.parse(
      await service.getPaperQuestions("n5-2012-12"),
    );

    expect(res.paper.year).toBe(2012);
    expect(res.paper.month).toBe(12);
    expect(res.questions.length).toBe(67);
    expect(res.questions[0].questionNumber).toBe(1);
    expect(res.questions[res.questions.length - 1].questionNumber).toBe(67);
  });

  it("filters questions by level and section", async () => {
    const listening = await service.getQuestions({
      level: "N5",
      section: "listening",
    });
    expect(listening.length).toBeGreaterThanOrEqual(15);
    for (const q of listening) {
      expect(q.section).toBe("listening");
      expect(q.audioText?.length).toBeGreaterThan(10);
    }
  });

  it("records learner attempts and clears mistakes once answered correctly", async () => {
    const saved = await service.recordAttempt(userId, {
      paperId: "n5-2012-12",
      level: "N5",
      mode: "paper",
      correct: 50,
      total: 67,
      durationSec: 1800,
      wrongQuestionIds: ["n5-2012-12:q001", "n5-2012-12:q002"],
      correctQuestionIds: ["n5-2012-12:q003"],
    });
    expect(saved.passed).toBe(true);
    expect(saved.paperTitle).toBe("JLPT N5 · 12/2012");

    await service.recordAttempt(userId, {
      paperId: null,
      level: "N5",
      mode: "mistakes",
      correct: 1,
      total: 2,
      durationSec: 60,
      wrongQuestionIds: ["n5-2012-12:q002"],
      correctQuestionIds: ["n5-2012-12:q001"],
    });

    const history = await service.getUserAttempts(userId, "N5");
    expect(history.attempts).toHaveLength(2);
    expect(history.mistakeIds).toEqual(["n5-2012-12:q002"]);
  });

  it("scores each skill by the last answer to its questions", async () => {
    const { questions } = await service.getPaperQuestions("n5-2012-12");
    const pick = (section: string) =>
      questions.filter((q) => q.section === section).map(({ id }) => id);
    const [firstWord, secondWord] = pick("vocab");
    const [firstRule] = pick("grammar");
    const attempt = { correct: 1, total: 2, durationSec: 60 };

    await service.recordAttempt(userId, {
      ...attempt,
      level: "N5",
      mode: "mock",
      wrongQuestionIds: [firstWord, secondWord, "not-in-the-bank"],
      correctQuestionIds: [firstRule],
    });
    await service.recordAttempt(userId, {
      ...attempt,
      level: "N5",
      mode: "mistakes",
      wrongQuestionIds: [],
      correctQuestionIds: [firstWord],
    });

    const { skills } = examAttemptsResponseSchema.parse(
      await service.getUserAttempts(userId, "N5"),
    );
    expect(skills).toEqual([
      { section: "vocab", correct: 1, total: 2 },
      { section: "grammar", correct: 1, total: 1 },
    ]);
    expect((await service.getUserAttempts(userId, "N4")).skills).toEqual([]);
  });

  it("leaves out mistakes that it cannot open again", async () => {
    await service.recordAttempt(userId, {
      level: "N4",
      mode: "vocab",
      correct: 0,
      total: 2,
      durationSec: 60,
      // The first question comes with the app and is not on the server
      wrongQuestionIds: ["n4-v-01", "n4-practice-1:q001"],
      correctQuestionIds: [],
    });

    const { attempts, mistakeIds } = await service.getUserAttempts(
      userId,
      "N4",
    );
    expect(attempts).toHaveLength(1);
    expect(mistakeIds).toEqual(["n4-practice-1:q001"]);
  });
});

describe("an attempt that is sent later", () => {
  const attempt = {
    requestId: "1798300000000-a1b2c",
    completedAt: "2026-12-20T03:00:00.000Z",
    level: "N5",
    mode: "mock",
    correct: 9,
    total: 10,
    durationSec: 300,
    wrongQuestionIds: ["n5-2010:q001"],
    correctQuestionIds: ["n5-2010:q002"],
  } as const satisfies CreateExamAttemptRequest;
  const request = () => ({
    ...attempt,
    wrongQuestionIds: [...attempt.wrongQuestionIds],
    correctQuestionIds: [...attempt.correctQuestionIds],
  });

  it("counts once, however often it arrives", async () => {
    const onPass = vi.fn();
    service.onPass(onPass);

    const first = await service.recordAttempt(userId, request());
    const second = await service.recordAttempt(userId, request());

    expect(second).toEqual(first);
    expect(onPass.mock.calls).toEqual([[userId]]);
    const { attempts } = await service.getUserAttempts(userId, "N5");
    expect(attempts).toHaveLength(1);

    // Someone else can have the same one.
    const other = await service.recordAttempt(await addUser(), request());
    expect(other.id).not.toBe(first.id);
  });

  it("keeps the time it was finished, but none in the future", async () => {
    const late = await service.recordAttempt(userId, request());
    expect(late.completedAt).toBe(attempt.completedAt);

    const ahead = await service.recordAttempt(userId, {
      ...request(),
      requestId: "ahead",
      completedAt: new Date(Date.now() + 86_400_000).toISOString(),
    });
    expect(Date.parse(ahead.completedAt)).toBeLessThanOrEqual(Date.now());
  });

  it("lets the answers given after it count", async () => {
    await service.recordAttempt(userId, {
      level: "N5",
      mode: "mistakes",
      correct: 1,
      total: 1,
      durationSec: 10,
      wrongQuestionIds: [],
      correctQuestionIds: ["n5-2010:q001"],
    });
    await service.recordAttempt(userId, request());

    const { mistakeIds } = await service.getUserAttempts(userId, "N5");
    expect(mistakeIds).toEqual([]);
  });

  it("still takes attempts without an id, as older versions send them", async () => {
    const { requestId: _id, completedAt: _at, ...old } = request();
    await service.recordAttempt(userId, old);
    await service.recordAttempt(userId, old);
    const { attempts } = await service.getUserAttempts(userId, "N5");
    expect(attempts).toHaveLength(2);
  });
});
