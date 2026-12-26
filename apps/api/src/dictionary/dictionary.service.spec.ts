import {
  type ActivityPhrase,
  type DictionaryWord,
  readTextResponseSchema,
} from "@ie307/contracts";
import { BadRequestException, NotFoundException } from "@nestjs/common";
import type { ConfigService } from "@nestjs/config";
import { beforeAll, expect, it } from "vitest";
import { createDrizzleConfig } from "../config/database.config.js";
import type { Database } from "../db/relations.js";
import { users } from "../db/schema.js";
import { TodayService } from "../today/today.service.js";
import { DictionaryService } from "./dictionary.service.js";
import { WordIndexFile } from "./word-index.js";

const MESSAGE = "こんにちは！昨日、友だちと映画を見ました。楽しかった！";

let dictionary: DictionaryService;
let today: TodayService;
let userId: number;
let otherId: number;

beforeAll(async () => {
  const config = {
    get: () => undefined,
    getOrThrow: () => "pglite://memory",
  } as unknown as ConfigService;
  const options = await createDrizzleConfig(config);
  if (!("db" in options)) throw new Error("Expected embedded PGlite DB");
  const db = options.db as unknown as Database;
  dictionary = new DictionaryService(db, new WordIndexFile());
  today = new TodayService(db);
  const rows = await db
    .insert(users)
    .values(
      ["words1", "words2"].map((name) => ({
        email: `${name}@example.com`,
        name,
      })),
    )
    .returning({ id: users.id });
  [userId, otherId] = rows.map(({ id }) => id);
}, 60_000);

async function find(headword: string): Promise<DictionaryWord> {
  const { tokens } = readTextResponseSchema.parse(
    await dictionary.read(userId, MESSAGE),
  );
  const word = tokens
    .flatMap(({ words }) => words)
    .find((candidate) => candidate.headword === headword);
  if (!word) throw new Error(`${headword} was not found`);
  return word;
}

function add(word: DictionaryWord, id = userId): Promise<ActivityPhrase> {
  const start = MESSAGE.indexOf("見ました");
  return dictionary.addPhrase(id, {
    phraseId: word.phraseId,
    headword: word.headword,
    meaningIn: "vi",
    text: MESSAGE,
    span: { start, end: start + "見ました".length },
  });
}

it("explains the words of a message", async () => {
  await expect(find("見る")).resolves.toMatchObject({
    reading: "みる",
    level: "N5",
    kinds: expect.arrayContaining(["verb", "transitive"]),
    vietnamese: expect.stringContaining("xem"),
    english: expect.arrayContaining([expect.stringContaining("to see")]),
    forms: ["polite", "past"],
  });
});

it("turns a word into a card with its sentence as the example", async () => {
  const word = await find("見る");
  const phrase = await add(word);
  expect(phrase).toMatchObject({
    text: "見る",
    pronunciation: "みる",
    isFromChat: true,
    example: {
      text: "昨日、友だちと映画を見ました。",
      translation: null,
      spans: [{ start: 10, end: 14 }],
    },
  });

  // Saving it again only refreshes the example.
  await expect(add(word)).resolves.toEqual(phrase);
  const { cards } = await today.sync(userId, {
    language: "ja",
    actions: [
      { type: "saveWord", phraseId: phrase.id, date: "2026-12-23" },
      { type: "saveWord", phraseId: phrase.id, date: "2026-12-23" },
    ],
  });
  expect(cards.map(({ phraseId }) => phraseId)).toEqual([phrase.id]);
  const phrases = await today.getPhrases(userId, "ja");
  expect(phrases).toContainEqual(phrase);
});

it("refuses words of someone else and places outside of the text", async () => {
  const word = await find("見る");
  await expect(add(word, otherId)).rejects.toThrow(NotFoundException);
  await expect(
    dictionary.addPhrase(userId, {
      phraseId: word.phraseId,
      headword: word.headword,
      meaningIn: "en",
      text: "見る",
      span: { start: 0, end: 5 },
    }),
  ).rejects.toThrow(BadRequestException);
});
