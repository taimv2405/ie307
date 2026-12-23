import { describe, expect, it, vi } from "vitest";
import type { Database } from "../db/relations.js";
import { SpeakingCatalogService } from "./speaking-catalog.service.js";

function setup(rows: unknown[], exists = true) {
  const orderBy = vi.fn().mockResolvedValue(rows);
  const where = vi.fn().mockReturnValue({ orderBy });
  const from = vi.fn().mockReturnValue({ where, orderBy });
  const select = vi.fn().mockReturnValue({ from });
  const findFirst = vi
    .fn()
    .mockResolvedValue(exists ? { id: "test" } : undefined);
  const db = {
    select,
    query: {
      speakingGroups: { findFirst },
      speakingTopics: { findFirst },
    },
  };
  return {
    service: new SpeakingCatalogService(db as unknown as Database),
    select,
    findFirst,
    where,
    orderBy,
  };
}

describe("SpeakingCatalogService", () => {
  it("returns validated groups", async () => {
    const rows = [{ id: "test", nameEn: "Test", nameVi: "Test", sortOrder: 1 }];
    const { service, orderBy } = setup(rows);
    expect(await service.groups()).toEqual(rows);
    expect(orderBy).toHaveBeenCalledOnce();
  });

  it("returns empty topics for an existing group", async () => {
    const { service, findFirst, where } = setup([]);
    expect(await service.topics("test")).toEqual([]);
    expect(findFirst).toHaveBeenCalledWith({ where: { id: "test" } });
    expect(where).toHaveBeenCalledOnce();
  });

  it("rejects unknown groups", async () => {
    const { service, select } = setup([], false);
    await expect(service.topics("missing")).rejects.toThrow(
      "Speaking group not found",
    );
    expect(select).not.toHaveBeenCalled();
  });

  it("rejects unknown topics", async () => {
    const { service, select } = setup([], false);
    await expect(service.phrases("missing")).rejects.toThrow(
      "Speaking topic not found",
    );
    expect(select).not.toHaveBeenCalled();
  });

  it("returns validated active phrases", async () => {
    const rows = [
      {
        id: "test-01",
        topicId: "test",
        english: "Hello.",
        vietnamese: "Xin chào.",
        difficulty: "A1",
        audioUrl: null,
        sortOrder: 1,
        isActive: true,
      },
    ];
    const { service, where } = setup(rows);
    expect(await service.phrases("test")).toEqual(rows);
    expect(where).toHaveBeenCalledOnce();
  });

  it("rejects inactive rows if returned by the database", async () => {
    const { service } = setup([
      {
        id: "test-01",
        topicId: "test",
        english: "Hello.",
        vietnamese: "Xin chào.",
        difficulty: "A1",
        audioUrl: null,
        sortOrder: 1,
        isActive: false,
      },
    ]);
    await expect(service.phrases("test")).rejects.toThrow();
  });
});
