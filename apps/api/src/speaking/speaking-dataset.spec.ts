import { describe, expect, it } from "vitest";
import { speakingDataset } from "./speaking-dataset.js";

describe("speaking dataset v1", () => {
  const topics = speakingDataset.flatMap((group) => [...group.topics]);
  const phrases = topics.flatMap((topic) => [...topic.phrases]);

  it("covers all 30 topics with five phrases each", () => {
    expect(speakingDataset.map((group) => group.topics.length)).toEqual([
      6, 8, 8, 8,
    ]);
    expect(topics).toHaveLength(30);
    expect(phrases).toHaveLength(150);
    for (const topic of topics) {
      expect(topic.phrases).toHaveLength(5);
    }
  });

  it("has unique stable IDs and contiguous ordering within each parent", () => {
    for (const rows of [speakingDataset, topics, phrases]) {
      expect(new Set(rows.map((row) => row.id)).size).toBe(rows.length);
      for (const row of rows) {
        expect(row.id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      }
    }
    expect(speakingDataset.map((group) => group.sortOrder)).toEqual([
      1, 2, 3, 4,
    ]);
    for (const group of speakingDataset) {
      expect(group.topics.map((topic) => topic.sortOrder)).toEqual(
        Array.from({ length: group.topics.length }, (_, i) => i + 1),
      );
    }
    for (const topic of topics) {
      expect(topic.phrases.map((phrase) => phrase.sortOrder)).toEqual([
        1, 2, 3, 4, 5,
      ]);
    }
  });

  it("contains valid bilingual content and no duplicate English phrases", () => {
    const normalized = phrases.map((phrase) =>
      phrase.english.toLowerCase().replace(/[^a-z0-9]/g, ""),
    );
    expect(new Set(normalized).size).toBe(150);
    for (const row of [...speakingDataset, ...topics]) {
      expect(row.nameEn.trim()).not.toBe("");
      expect(row.nameVi.trim()).not.toBe("");
    }
    for (const phrase of phrases) {
      expect(phrase.english.trim()).toBe(phrase.english);
      expect(phrase.english.length).toBeGreaterThan(0);
      expect(phrase.english.length).toBeLessThanOrEqual(500);
      expect(phrase.vietnamese.trim()).not.toBe("");
      expect(["A1", "A2", "B1", "B2"]).toContain(phrase.difficulty);
      expect(phrase.audioUrl).toBeNull();
    }
  });

  it("preserves the five bundled sample IDs and bilingual texts", () => {
    const samples = [
      [
        "say-that-again",
        "Could you say that again?",
        "Bạn có thể nói lại được không?",
      ],
      [
        "get-to-the-station",
        "How do I get to the station?",
        "Tôi đi đến nhà ga bằng cách nào?",
      ],
      [
        "glass-of-water",
        "I'd like a glass of water, please.",
        "Cho tôi một ly nước nhé.",
      ],
      [
        "store-close",
        "What time does the store close?",
        "Cửa hàng đóng cửa lúc mấy giờ?",
      ],
      [
        "something-to-read",
        "I'm looking for something to read.",
        "Tôi đang tìm thứ gì đó để đọc.",
      ],
    ];
    for (const [id, english, vietnamese] of samples) {
      expect(phrases.find((phrase) => phrase.id === id)).toMatchObject({
        english,
        vietnamese,
      });
    }
  });
});
