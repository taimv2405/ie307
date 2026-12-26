import {
  type CreateExamAttemptRequest,
  type ExamAttemptRecord,
  type ExamAttemptsResponse,
  type ExamMode,
  type ExamPaperQuestionsResponse,
  type ExamPapersResponse,
  type ExamPaperSummary,
  type ExamQuestion,
  type ExamSectionCounts,
  JLPT_SECTIONS,
  type JlptLevel,
  type JlptSection,
} from "@ie307/contracts";
import {
  Injectable,
  Logger,
  NotFoundException,
  type OnModuleInit,
} from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { and, asc, desc, eq, inArray, notInArray, sql } from "drizzle-orm";
import type { Database } from "../db/relations.js";
import { examAttempts, examPapers, examQuestions } from "../db/schema.js";
import { loadExamSeedPapers } from "./data/load-papers.js";

const PASS_THRESHOLD_PERCENT = 60;
const MAX_RETURNED_ATTEMPTS = 200;
const UPSERT_CHUNK_SIZE = 100;

function emptyCounts(): ExamSectionCounts {
  return { vocab: 0, grammar: 0, reading: 0, listening: 0 };
}

function toContractQuestion(
  row: typeof examQuestions.$inferSelect,
  paperTitle: string,
): ExamQuestion {
  return {
    id: row.id,
    paperId: row.paperId,
    level: row.level,
    section: row.section,
    paperLabel: paperTitle,
    questionNumber: row.questionNumber,
    questionType: row.questionType,
    prompt: row.prompt,
    passage: row.passage,
    audioText: row.audioText,
    furigana: row.furigana,
    options: row.options,
    correctIndex: row.correctIndex,
    explanationVi: row.explanationVi,
    explanationEn: row.explanationEn,
  };
}

@Injectable()
export class ExamService implements OnModuleInit {
  private readonly logger = new Logger(ExamService.name);

  private readonly passListeners = new Set<(userId: number) => void>();

  constructor(@InjectDrizzle() private readonly db: Database) {}

  async onModuleInit() {
    try {
      await this.seedExamBank();
    } catch (error) {
      this.logger.error(
        "Could not seed JLPT exam bank. Run `pnpm -F api db:migrate`, then restart.",
        error instanceof Error ? error.stack : error,
      );
    }
  }

  /** Idempotently syncs JSON JLPT level datasets into Postgres / PGlite. */
  async seedExamBank() {
    const papers = loadExamSeedPapers();
    if (papers.length === 0) {
      return;
    }

    const paperRows: (typeof examPapers.$inferInsert)[] = papers.map((p) => ({
      id: p.id,
      level: p.level,
      year: p.year,
      month: p.month,
      title: p.title,
      source: p.source,
      timeLimitSec: p.timeLimitSec,
      sortOrder: p.sortOrder,
      isActive: true,
    }));

    const questionRows: (typeof examQuestions.$inferInsert)[] = papers.flatMap(
      (p) =>
        p.questions.map((q) => ({
          id: q.id,
          paperId: p.id,
          level: q.level,
          section: q.section,
          questionNumber: q.questionNumber,
          questionType: q.questionType ?? null,
          prompt: q.prompt,
          passage: q.passage ?? null,
          audioText: q.audioText ?? null,
          furigana: q.furigana ?? null,
          options: q.options,
          correctIndex: q.correctIndex,
          explanationVi: q.explanationVi,
          explanationEn: q.explanationEn,
          isActive: true,
        })),
    );

    await this.db.transaction(async (tx) => {
      await tx
        .insert(examPapers)
        .values(paperRows)
        .onConflictDoUpdate({
          target: examPapers.id,
          set: {
            level: sql`excluded.level`,
            year: sql`excluded.year`,
            month: sql`excluded.month`,
            title: sql`excluded.title`,
            source: sql`excluded.source`,
            timeLimitSec: sql`excluded.time_limit_sec`,
            sortOrder: sql`excluded.sort_order`,
            isActive: true,
          },
        });

      for (let i = 0; i < questionRows.length; i += UPSERT_CHUNK_SIZE) {
        const chunk = questionRows.slice(i, i + UPSERT_CHUNK_SIZE);
        await tx
          .insert(examQuestions)
          .values(chunk)
          .onConflictDoUpdate({
            target: examQuestions.id,
            set: {
              paperId: sql`excluded.paper_id`,
              level: sql`excluded.level`,
              section: sql`excluded.section`,
              questionNumber: sql`excluded.question_number`,
              questionType: sql`excluded.question_type`,
              prompt: sql`excluded.prompt`,
              passage: sql`excluded.passage`,
              audioText: sql`excluded.audio_text`,
              furigana: sql`excluded.furigana`,
              options: sql`excluded.options`,
              correctIndex: sql`excluded.correct_index`,
              explanationVi: sql`excluded.explanation_vi`,
              explanationEn: sql`excluded.explanation_en`,
              isActive: true,
            },
          });
      }

      const seededIds = questionRows.map((q) => q.id);
      if (seededIds.length > 0) {
        const seededPaperIds = paperRows.map((p) => p.id);
        await tx
          .update(examQuestions)
          .set({ isActive: false })
          .where(
            and(
              inArray(examQuestions.paperId, seededPaperIds),
              notInArray(examQuestions.id, seededIds),
            ),
          );
      }
    });

    this.logger.log(
      `Synced ${paperRows.length} JLPT exam papers (${questionRows.length} questions) into DB`,
    );
  }

  async getPapersByLevel(level: JlptLevel): Promise<ExamPapersResponse> {
    const papers = await this.db
      .select()
      .from(examPapers)
      .where(and(eq(examPapers.level, level), eq(examPapers.isActive, true)))
      .orderBy(desc(examPapers.sortOrder), desc(examPapers.year));

    if (papers.length === 0) {
      return {
        level,
        papers: [],
        totalQuestions: 0,
        sectionCounts: emptyCounts(),
      };
    }

    const paperIds = papers.map((p) => p.id);
    const questionMeta = await this.db
      .select({
        paperId: examQuestions.paperId,
        section: examQuestions.section,
      })
      .from(examQuestions)
      .where(
        and(
          inArray(examQuestions.paperId, paperIds),
          eq(examQuestions.isActive, true),
        ),
      );

    const byPaper = new Map<string, ExamSectionCounts>();
    const totalCounts = emptyCounts();

    for (const row of questionMeta) {
      const counts = byPaper.get(row.paperId) ?? emptyCounts();
      counts[row.section] += 1;
      byPaper.set(row.paperId, counts);
      totalCounts[row.section] += 1;
    }

    const summaries: ExamPaperSummary[] = papers.map((p) => {
      const counts = byPaper.get(p.id) ?? emptyCounts();
      const questionCount =
        counts.vocab + counts.grammar + counts.reading + counts.listening;
      return {
        id: p.id,
        level: p.level,
        year: p.year,
        month: p.month,
        title: p.title,
        source: p.source,
        timeLimitSec: p.timeLimitSec,
        questionCount,
        sectionCounts: counts,
      };
    });

    return {
      level,
      papers: summaries,
      totalQuestions: questionMeta.length,
      sectionCounts: totalCounts,
    };
  }

  async getPaperQuestions(
    paperId: string,
  ): Promise<ExamPaperQuestionsResponse> {
    const [paper] = await this.db
      .select()
      .from(examPapers)
      .where(and(eq(examPapers.id, paperId), eq(examPapers.isActive, true)))
      .limit(1);

    if (!paper) {
      throw new NotFoundException(`Exam paper "${paperId}" not found`);
    }

    const rows = await this.db
      .select()
      .from(examQuestions)
      .where(
        and(
          eq(examQuestions.paperId, paperId),
          eq(examQuestions.isActive, true),
        ),
      )
      .orderBy(asc(examQuestions.questionNumber));

    const sectionCounts = emptyCounts();
    for (const row of rows) {
      sectionCounts[row.section] += 1;
    }

    return {
      paper: {
        id: paper.id,
        level: paper.level,
        year: paper.year,
        month: paper.month,
        title: paper.title,
        source: paper.source,
        timeLimitSec: paper.timeLimitSec,
        questionCount: rows.length,
        sectionCounts,
      },
      questions: rows.map((row) => toContractQuestion(row, paper.title)),
    };
  }

  async getQuestions(params: {
    level: JlptLevel;
    section?: JlptSection;
    ids?: string[];
    limit?: number;
  }): Promise<ExamQuestion[]> {
    const papers = await this.db
      .select({ id: examPapers.id, title: examPapers.title })
      .from(examPapers)
      .where(eq(examPapers.isActive, true));
    const titleByPaperId = new Map(papers.map((p) => [p.id, p.title]));

    if (params.ids && params.ids.length > 0) {
      const rows = await this.db
        .select()
        .from(examQuestions)
        .where(
          and(
            inArray(examQuestions.id, params.ids),
            eq(examQuestions.isActive, true),
          ),
        )
        .orderBy(asc(examQuestions.paperId), asc(examQuestions.questionNumber));
      return rows.map((row) =>
        toContractQuestion(
          row,
          titleByPaperId.get(row.paperId) ?? `JLPT ${row.level}`,
        ),
      );
    }

    const conditions = [
      eq(examQuestions.level, params.level),
      eq(examQuestions.isActive, true),
    ];
    if (params.section) {
      conditions.push(eq(examQuestions.section, params.section));
    }

    const rows = await this.db
      .select()
      .from(examQuestions)
      .where(and(...conditions))
      .orderBy(asc(examQuestions.paperId), asc(examQuestions.questionNumber));

    const capped =
      params.limit && params.limit > 0 ? rows.slice(0, params.limit) : rows;
    return capped.map((row) =>
      toContractQuestion(
        row,
        titleByPaperId.get(row.paperId) ?? `JLPT ${row.level}`,
      ),
    );
  }

  onPass(listener: (userId: number) => void) {
    this.passListeners.add(listener);
  }

  async recordAttempt(
    userId: number,
    body: CreateExamAttemptRequest,
  ): Promise<ExamAttemptRecord> {
    const percentage = Math.round((body.correct / body.total) * 100);
    const passed = percentage >= PASS_THRESHOLD_PERCENT;

    let validPaperId: string | null = null;
    let paperTitle: string | null = null;
    if (body.paperId) {
      const [paper] = await this.db
        .select({ id: examPapers.id, title: examPapers.title })
        .from(examPapers)
        .where(eq(examPapers.id, body.paperId))
        .limit(1);
      if (paper) {
        validPaperId = paper.id;
        paperTitle = paper.title;
      }
    }

    const [inserted] = await this.db
      .insert(examAttempts)
      .values({
        userId,
        requestId: body.requestId,
        paperId: validPaperId,
        level: body.level,
        mode: body.mode,
        correct: body.correct,
        total: body.total,
        percentage,
        passed,
        durationSec: Math.max(1, body.durationSec),
        wrongQuestionIds: body.wrongQuestionIds,
        correctQuestionIds: body.correctQuestionIds,
        // The clock of a phone can be ahead.
        completedAt: body.completedAt
          ? new Date(Math.min(Date.now(), Date.parse(body.completedAt)))
          : undefined,
      })
      .onConflictDoNothing({
        target: [examAttempts.userId, examAttempts.requestId],
      })
      .returning();
    if (inserted && passed) {
      for (const listener of this.passListeners) listener(userId);
    }

    // Without a new row, the app is sending one again whose answer it missed.
    const attempt =
      inserted ??
      (await this.db.query.examAttempts.findFirst({
        where: { userId, requestId: body.requestId },
      }));

    return {
      id: String(attempt.id),
      paperId: attempt.paperId,
      paperTitle,
      level: attempt.level,
      mode: attempt.mode as ExamMode,
      correct: attempt.correct,
      total: attempt.total,
      percentage: attempt.percentage,
      passed: attempt.passed,
      durationSec: attempt.durationSec,
      completedAt: attempt.completedAt.toISOString(),
    };
  }

  async getUserAttempts(
    userId: number,
    level?: JlptLevel,
  ): Promise<ExamAttemptsResponse> {
    const conditions = [eq(examAttempts.userId, userId)];
    if (level) {
      conditions.push(eq(examAttempts.level, level));
    }

    const rows = await this.db
      .select()
      .from(examAttempts)
      .where(and(...conditions))
      .orderBy(desc(examAttempts.completedAt), desc(examAttempts.id));

    const papers = await this.db
      .select({ id: examPapers.id, title: examPapers.title })
      .from(examPapers);
    const titleByPaperId = new Map(papers.map((p) => [p.id, p.title]));

    // Replay attempts oldest -> newest, so the last answer to a question counts
    const lastAnswers = new Map<string, boolean>();
    for (let i = rows.length - 1; i >= 0; i -= 1) {
      const row = rows[i];
      for (const id of row.wrongQuestionIds) lastAnswers.set(id, false);
      for (const id of row.correctQuestionIds) lastAnswers.set(id, true);
    }

    const attempts: ExamAttemptRecord[] = rows
      .slice(0, MAX_RETURNED_ATTEMPTS)
      .map((row) => ({
        id: String(row.id),
        paperId: row.paperId,
        paperTitle: row.paperId
          ? (titleByPaperId.get(row.paperId) ?? null)
          : null,
        level: row.level,
        mode: row.mode as ExamMode,
        correct: row.correct,
        total: row.total,
        percentage: row.percentage,
        passed: row.passed,
        durationSec: row.durationSec,
        completedAt: row.completedAt.toISOString(),
      }));

    return { attempts, ...(await this.reviewAnswers(lastAnswers)) };
  }

  /**
   * Attempts can hold questions that are not in the bank: the ones that come
   * with the app, or ones taken out since. Those cannot be opened again.
   */
  private async reviewAnswers(
    lastAnswers: ReadonlyMap<string, boolean>,
  ): Promise<Pick<ExamAttemptsResponse, "mistakeIds" | "skills">> {
    if (lastAnswers.size === 0) {
      return { mistakeIds: [], skills: [] };
    }
    const questions = await this.db
      .select({ id: examQuestions.id, section: examQuestions.section })
      .from(examQuestions)
      .where(
        and(
          inArray(examQuestions.id, [...lastAnswers.keys()]),
          eq(examQuestions.isActive, true),
        ),
      );
    const known = new Set(questions.map(({ id }) => id));

    const skills = JLPT_SECTIONS.map((section) => {
      const answered = questions.filter((q) => q.section === section);
      return {
        section,
        correct: answered.filter(({ id }) => lastAnswers.get(id)).length,
        total: answered.length,
      };
    }).filter(({ total }) => total > 0);

    return {
      mistakeIds: [...lastAnswers]
        .filter(([id, correct]) => !correct && known.has(id))
        .map(([id]) => id),
      skills,
    };
  }
}
