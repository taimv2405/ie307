import type { SpeakingAssessment } from "@ie307/contracts";
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { and, desc, eq } from "drizzle-orm";
import type { Database } from "../db/relations.js";
import { speakingAttempts } from "../db/schema.js";

type AttemptInput = {
  phraseId: string;
  sessionId: string;
  requestId: string;
  stage: "baseline" | "word" | "chunk" | "sentence";
  referenceText: string;
  assessment: SpeakingAssessment;
};

@Injectable()
export class SpeakingAttemptService {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  // Internal only: userId must come from a verified principal.
  async save(userId: number, input: AttemptInput) {
    if (!Number.isSafeInteger(userId) || userId <= 0) {
      throw new BadRequestException("Invalid user");
    }
    const phrase = await this.db.query.speakingPhrases.findFirst({
      where: { id: input.phraseId, isActive: true },
    });
    if (!phrase) throw new NotFoundException("Speaking phrase not found");
    const referenceText = input.referenceText.trim();
    if (
      !referenceText ||
      referenceText.length > 500 ||
      ((input.stage === "baseline" || input.stage === "sentence") &&
        referenceText !== phrase.english)
    ) {
      throw new BadRequestException("Invalid reference text");
    }
    const assessment = input.assessment;
    const scores = assessment.reliable ? assessment.scores : null;
    if (assessment.reliable && !scores) {
      throw new BadRequestException("Reliable assessment requires scores");
    }
    const [attempt] = await this.db
      .insert(speakingAttempts)
      .values({
        userId,
        phraseId: input.phraseId,
        sessionId: input.sessionId,
        requestId: input.requestId,
        stage: input.stage,
        referenceText,
        provider: assessment.provider,
        reliable: assessment.reliable,
        overallScore: scores?.overall ?? null,
        accuracyScore: scores?.accuracy ?? null,
        fluencyScore: scores?.fluency ?? null,
        prosodyScore: scores?.prosody ?? null,
        assessmentDetails: { ...assessment, scores },
      })
      .onConflictDoNothing({
        target: [speakingAttempts.userId, speakingAttempts.requestId],
      })
      .returning();
    if (attempt) return attempt;
    const [existing] = await this.db
      .select()
      .from(speakingAttempts)
      .where(
        and(
          eq(speakingAttempts.userId, userId),
          eq(speakingAttempts.requestId, input.requestId),
        ),
      )
      .limit(1);
    if (
      !existing ||
      existing.phraseId !== input.phraseId ||
      existing.sessionId !== input.sessionId ||
      existing.stage !== input.stage ||
      existing.referenceText !== referenceText
    ) {
      throw new ConflictException("Attempt request ID conflict");
    }
    return existing;
  }

  async history(userId: number, phraseId?: string, limit = 30) {
    if (
      !Number.isSafeInteger(userId) ||
      userId <= 0 ||
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 100
    ) {
      throw new BadRequestException("Invalid history query");
    }
    return this.db
      .select()
      .from(speakingAttempts)
      .where(
        and(
          eq(speakingAttempts.userId, userId),
          phraseId ? eq(speakingAttempts.phraseId, phraseId) : undefined,
        ),
      )
      .orderBy(desc(speakingAttempts.createdAt), desc(speakingAttempts.id))
      .limit(limit);
  }
}
