import {
  type ActivityPhrase,
  hasJapanese,
  type ReadTextResponse,
  type SaveReadingWordRequest,
  type WordLookup,
} from "@ie307/contracts";
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import {
  hours,
  InjectThrottlerStorage,
  minutes,
  ThrottlerException,
  type ThrottlerStorage,
} from "@nestjs/throttler";
import { and, eq, isNull } from "drizzle-orm";
import type { Database } from "../../db/relations.js";
import { readings, sentences, wordLookups } from "../../db/schema.js";
import { DictionaryService } from "../../dictionary/dictionary.service.js";
import type { FoundMeaning } from "./meaning-draft.js";
import { MeaningFinderService } from "./meaning-finder.service.js";

const LIMITS = [
  { name: "lookup-burst", ttl: minutes(1), limit: 20 },
  { name: "lookup-daily", ttl: hours(24), limit: 300 },
];

@Injectable()
export class WordLookupService {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    @InjectThrottlerStorage() private readonly throttler: ThrottlerStorage,
    private readonly dictionary: DictionaryService,
    private readonly finder: MeaningFinderService,
  ) {}

  async getWords(
    userId: number,
    sentenceId: number,
  ): Promise<ReadTextResponse> {
    const { text } = await this.getSentence(userId, sentenceId);
    return this.dictionary.read(userId, text);
  }

  async lookUp(
    userId: number,
    sentenceId: number,
    start: number,
  ): Promise<WordLookup> {
    const { text } = await this.getSentence(userId, sentenceId);
    const { words, span } = await this.getWord(userId, text, start);

    const saved = await this.findSaved(sentenceId, start);
    if (saved) {
      return saved;
    }
    await this.countRequest(userId);
    await this.save(
      sentenceId,
      start,
      await this.finder.find(text, span, words),
    );
    const added = await this.findSaved(sentenceId, start);
    if (!added) {
      throw new NotFoundException(`Sentence ${sentenceId} not found`);
    }
    return added;
  }

  async addPhrase(
    userId: number,
    sentenceId: number,
    { start, phraseId, meaningIn }: SaveReadingWordRequest,
  ): Promise<ActivityPhrase> {
    const { text, translation, readingTitle } = await this.getSentence(
      userId,
      sentenceId,
    );
    const { words, span } = await this.getWord(userId, text, start);
    const word = words.find((candidate) => candidate.phraseId === phraseId);
    if (!word) {
      throw new NotFoundException(`There is no word ${phraseId}`);
    }

    const lookup = await this.findSaved(sentenceId, start);
    const inSentence = lookup?.phraseId === phraseId ? lookup.meaning : null;
    return this.dictionary.savePhrase(userId, {
      id: phraseId,
      text: word.headword,
      pronunciation: word.reading,
      meaning:
        (meaningIn === "vi" && (inSentence ?? word.vietnamese)) ||
        word.english[0],
      exampleText: text,
      exampleTranslation: translation,
      exampleSpans: [span],
      readingTitle,
      isFromChat: false,
    });
  }

  private async getWord(userId: number, text: string, start: number) {
    const { tokens } = await this.dictionary.read(userId, text);
    const token = tokens.find((candidate) => candidate.start === start);
    const surface = token?.pieces.map((piece) => piece.text).join("") ?? "";
    if (!token || !hasJapanese(surface)) {
      throw new BadRequestException("The sentence has no such word");
    }
    return { words: token.words, span: { start, end: start + surface.length } };
  }

  private async getSentence(userId: number, sentenceId: number) {
    const [sentence] = await this.db
      .select({
        text: sentences.text,
        translation: sentences.translation,
        readingTitle: readings.title,
      })
      .from(sentences)
      .innerJoin(readings, eq(readings.id, sentences.readingId))
      .where(and(eq(sentences.id, sentenceId), eq(readings.userId, userId)));
    if (!sentence) {
      throw new NotFoundException(`Sentence ${sentenceId} not found`);
    }
    return sentence;
  }

  private async findSaved(
    sentenceId: number,
    start: number,
  ): Promise<WordLookup | null> {
    const [row] = await this.db
      .select({
        phraseId: wordLookups.phraseId,
        meaning: wordLookups.meaning,
        translation: sentences.translation,
      })
      .from(wordLookups)
      .innerJoin(sentences, eq(sentences.id, wordLookups.sentenceId))
      .where(
        and(
          eq(wordLookups.sentenceId, sentenceId),
          eq(wordLookups.start, start),
        ),
      );
    return row?.translation ? { ...row, translation: row.translation } : null;
  }

  private async save(
    sentenceId: number,
    start: number,
    { translation, ...found }: FoundMeaning,
  ) {
    await this.db.transaction(async (tx) => {
      const [sentence] = await tx
        .select({ id: sentences.id })
        .from(sentences)
        .where(eq(sentences.id, sentenceId))
        .for("update");
      if (!sentence) {
        return;
      }
      await tx
        .update(sentences)
        .set({ translation })
        .where(
          and(eq(sentences.id, sentenceId), isNull(sentences.translation)),
        );
      await tx
        .insert(wordLookups)
        .values({ ...found, sentenceId, start })
        .onConflictDoNothing();
    });
  }

  private async countRequest(userId: number) {
    for (const { name, ttl, limit } of LIMITS) {
      const { isBlocked } = await this.throttler.increment(
        `${name}:${userId}`,
        ttl,
        limit,
        ttl,
        name,
      );
      if (isBlocked) {
        throw new ThrottlerException();
      }
    }
  }
}
