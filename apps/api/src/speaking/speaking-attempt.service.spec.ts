import { describe, expect, it, vi } from "vitest";
import type { Database } from "../db/relations.js";
import { SpeakingAttemptService } from "./speaking-attempt.service.js";

const input = {
  phraseId: "hello",
  sessionId: "aabbccdd-1234-4321-8123-123456789abc",
  requestId: "aabbccdd-1234-4321-8123-123456789abd",
  stage: "baseline" as const,
  referenceText: "Hello.",
  assessment: {
    provider: "openpronounce" as const,
    reliable: true,
    scores: { overall: 80, accuracy: 81, fluency: 82, prosody: 77 },
    transcript: "Hello",
    reasons: [],
    words: [],
  },
};

function setup(inserted: unknown[] = [{ id: 1 }], existing: unknown[] = []) {
  const returning = vi.fn().mockResolvedValue(inserted);
  const onConflictDoNothing = vi.fn().mockReturnValue({ returning });
  const values = vi.fn().mockReturnValue({ onConflictDoNothing });
  const insert = vi.fn().mockReturnValue({ values });
  const limit = vi.fn().mockResolvedValue(existing);
  const orderBy = vi.fn().mockReturnValue({ limit });
  const where = vi.fn().mockReturnValue({ limit, orderBy });
  const select = vi
    .fn()
    .mockReturnValue({ from: vi.fn().mockReturnValue({ where }) });
  const findFirst = vi.fn().mockResolvedValue({ english: "Hello." });
  const db = { insert, select, query: { speakingPhrases: { findFirst } } };
  return {
    service: new SpeakingAttemptService(db as unknown as Database),
    values,
    insert,
    findFirst,
    limit,
  };
}

describe("SpeakingAttemptService", () => {
  it("stores reliable scores and ownership", async () => {
    const { service, values } = setup();
    expect(await service.save(7, input)).toEqual({ id: 1 });
    expect(values).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 7,
        requestId: input.requestId,
        overallScore: 80,
      }),
    );
  });

  it("stores null scores for unreliable assessments", async () => {
    const { service, values } = setup();
    await service.save(7, {
      ...input,
      assessment: { ...input.assessment, reliable: false },
    });
    expect(values).toHaveBeenCalledWith(
      expect.objectContaining({
        overallScore: null,
        accuracyScore: null,
        fluencyScore: null,
        prosodyScore: null,
      }),
    );
  });

  it("returns existing attempt for duplicate request", async () => {
    const row = { ...input, id: 9 };
    const { service } = setup([], [row]);
    expect(await service.save(7, input)).toEqual(row);
  });

  it("rejects conflicting request metadata", async () => {
    const { service } = setup([], [{ ...input, stage: "word" }]);
    await expect(service.save(7, input)).rejects.toThrow(
      "Attempt request ID conflict",
    );
  });

  it("rejects mismatched full sentence", async () => {
    const { service, insert } = setup();
    await expect(
      service.save(7, { ...input, referenceText: "Other" }),
    ).rejects.toThrow("Invalid reference text");
    expect(insert).not.toHaveBeenCalled();
  });

  it("rejects invalid owner and history limit", async () => {
    const { service, insert } = setup();
    await expect(service.save(0, input)).rejects.toThrow("Invalid user");
    await expect(service.history(7, undefined, 101)).rejects.toThrow(
      "Invalid history query",
    );
    expect(insert).not.toHaveBeenCalled();
  });

  it("limits history", async () => {
    const { service, limit } = setup();
    await service.history(7, "hello", 10);
    expect(limit).toHaveBeenCalledWith(10);
  });
});
