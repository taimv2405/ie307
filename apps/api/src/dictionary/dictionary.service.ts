import {
  type ActivityPhrase,
  type DictionaryWord,
  type ReadTextResponse,
  type SaveDictionaryWordRequest,
} from "@ie307/contracts";
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import type { Database } from "../db/relations.js";
import { activityPhrases } from "../db/schema.js";
import { toActivityPhrase } from "../today/phrases/activity-phrase.js";
import { cutSentence } from "./cut-sentence.js";
import { hasKanji } from "./furigana.js";
import { type FoundWord, readText } from "./read-text.js";
import {
  type DictionaryEntry,
  type WordIndex,
  WordIndexFile,
} from "./word-index.js";
import { getWordKinds } from "./word-kinds.js";

type WordPhrase = Pick<
  typeof activityPhrases.$inferInsert,
  | "id"
  | "text"
  | "pronunciation"
  | "meaning"
  | "exampleText"
  | "exampleTranslation"
  | "exampleSpans"
  | "readingTitle"
  | "isFromChat"
>;

/** Two words can share both, and then the order tells them apart. */
function getPhraseId(
  index: WordIndex,
  userId: number,
  headword: string,
  entry: DictionaryEntry,
): string {
  const order = index
    .find(headword)
    .filter((match) => match.entry.reading === entry.reading)
    .findIndex((match) => match.entry.id === entry.id);
  return ["word", userId, headword, entry.reading, order].join("-");
}

const getReading = (headword: string, entry: DictionaryEntry) =>
  hasKanji(headword) ? entry.reading : null;

const getMeanings = ({ senses }: DictionaryEntry) =>
  senses.map(({ glosses }) => glosses.join(", "));

@Injectable()
export class DictionaryService {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly file: WordIndexFile,
  ) {}

  async read(userId: number, text: string): Promise<ReadTextResponse> {
    const index = await this.file.load();
    const toWord = ({ entry, dictionaryForm, forms }: FoundWord) => {
      const headword = hasKanji(dictionaryForm)
        ? dictionaryForm
        : entry.spelling;
      const word: DictionaryWord = {
        phraseId: getPhraseId(index, userId, headword, entry),
        headword,
        reading: getReading(headword, entry),
        kinds: getWordKinds(entry.senses[0].partsOfSpeech),
        level: entry.level,
        vietnamese: entry.vietnamese,
        english: getMeanings(entry),
        forms,
      };
      return word;
    };
    return {
      tokens: readText(index, text).map(({ start, pieces, words }) => ({
        start,
        pieces,
        words: words.map(toWord),
      })),
    };
  }

  /** Makes a review card out of a word, with the message as its example. */
  async addPhrase(
    userId: number,
    { phraseId, headword, meaningIn, text, span }: SaveDictionaryWordRequest,
  ): Promise<ActivityPhrase> {
    if (span.start >= span.end || span.end > text.length) {
      throw new BadRequestException("The text has no such word");
    }
    const index = await this.file.load();
    const found = index
      .find(headword)
      .find(
        ({ entry }) => getPhraseId(index, userId, headword, entry) === phraseId,
      );
    if (!found) {
      throw new NotFoundException(`There is no word ${headword}`);
    }

    const { entry } = found;
    const example = cutSentence(text, span);
    return this.savePhrase(userId, {
      id: phraseId,
      text: headword,
      pronunciation: getReading(headword, entry),
      meaning:
        (meaningIn === "vi" && entry.vietnamese) || getMeanings(entry)[0],
      exampleText: example.text,
      exampleTranslation: null,
      exampleSpans: [example.span],
      readingTitle: null,
      isFromChat: true,
    });
  }

  async savePhrase(
    userId: number,
    phrase: WordPhrase,
  ): Promise<ActivityPhrase> {
    const [row] = await this.db
      .insert(activityPhrases)
      .values({ ...phrase, language: "ja", userId, sortOrder: 0 })
      .onConflictDoUpdate({ target: activityPhrases.id, set: phrase })
      .returning();
    return toActivityPhrase(row);
  }
}
