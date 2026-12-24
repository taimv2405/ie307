import { splitWords, type WordLookup } from "@ie307/contracts";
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
import { and, arrayContains, desc, eq, isNull, sql } from "drizzle-orm";
import type { Database } from "../../db/relations.js";
import { readings, sentences, wordLookups } from "../../db/schema.js";
import { type FoundPhrase, toPhraseSpans } from "./phrase-draft.js";
import { PhraseFinderService } from "./phrase-finder.service.js";

const LIMITS = [
  { name: "lookup-burst", ttl: minutes(1), limit: 20 },
  { name: "lookup-daily", ttl: hours(24), limit: 300 },
];

@Injectable()
export class WordLookupService {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    @InjectThrottlerStorage() private readonly throttler: ThrottlerStorage,
    private readonly finder: PhraseFinderService,
  ) {}

  async lookUp(
    userId: number,
    sentenceId: number,
    wordIndex: number,
  ): Promise<WordLookup> {
    const sentence = await this.findSentence(userId, sentenceId);
    if (!sentence) {
      throw new NotFoundException(`Sentence ${sentenceId} not found`);
    }
    if (wordIndex >= splitWords(sentence.text).length) {
      throw new BadRequestException("The sentence has no such word");
    }

    const saved = await this.findSaved(sentenceId, wordIndex);
    if (saved) {
      return saved;
    }
    await this.countRequest(userId);
    const phrase = await this.finder.find(sentence.text, wordIndex);
    await this.save(sentenceId, phrase);
    const added = await this.findSaved(sentenceId, wordIndex);
    if (!added) {
      throw new NotFoundException(`Sentence ${sentenceId} not found`);
    }
    return added;
  }

  private async findSentence(userId: number, sentenceId: number) {
    const [sentence] = await this.db
      .select({ text: sentences.text })
      .from(sentences)
      .innerJoin(readings, eq(readings.id, sentences.readingId))
      .where(and(eq(sentences.id, sentenceId), eq(readings.userId, userId)));
    return sentence;
  }

  private async findSaved(
    sentenceId: number,
    wordIndex: number,
  ): Promise<WordLookup | null> {
    const [row] = await this.db
      .select({
        phraseId: wordLookups.id,
        headword: wordLookups.headword,
        pronunciation: wordLookups.pronunciation,
        meaning: wordLookups.meaning,
        wordIndexes: wordLookups.wordIndexes,
        text: sentences.text,
        translation: sentences.translation,
      })
      .from(wordLookups)
      .innerJoin(sentences, eq(sentences.id, wordLookups.sentenceId))
      .where(
        and(
          eq(wordLookups.sentenceId, sentenceId),
          arrayContains(wordLookups.wordIndexes, [wordIndex]),
        ),
      )
      .orderBy(
        desc(sql`cardinality(${wordLookups.wordIndexes})`),
        wordLookups.createdAt,
      )
      .limit(1);
    if (!row?.translation) {
      return null;
    }
    const { text, wordIndexes, translation, ...lookup } = row;
    return {
      ...lookup,
      translation,
      spans: toPhraseSpans(text, splitWords(text), wordIndexes),
    };
  }

  private async save(
    sentenceId: number,
    { translation, ...phrase }: FoundPhrase,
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
        .values({ ...phrase, sentenceId })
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
