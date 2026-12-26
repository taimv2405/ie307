import {
  type ActivityPhrase,
  type AnyActivityId,
  getCardStatus,
  LAST_REVIEW_STAGE,
  type LearningLanguage,
  scheduleReview,
  scheduleStage,
  splitWords,
  type TodayAction,
  type TodayState,
  type TodaySyncRequest,
} from "@ie307/contracts";
import { Injectable, Logger, type OnModuleInit } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import {
  and,
  asc,
  desc,
  eq,
  getColumns,
  inArray,
  isNotNull,
  isNull,
  lt,
  min,
  notExists,
  notInArray,
  or,
  sql,
} from "drizzle-orm";
import type { Database } from "../db/relations.js";
import {
  activityPhrases,
  customActivities,
  dayPlanPhrases,
  dayPlans,
  phraseCards,
  phraseReviews,
  readings,
  sentences,
  usedPhrases,
  wordLookups,
} from "../db/schema.js";
import { toPhraseSpans } from "../readings/lookup/phrase-draft.js";
import { toActivityPhrase } from "./phrases/activity-phrase.js";
import { PHRASE_DATASET } from "./phrases/index.js";
import { getLatestRun } from "./review-schedule.js";

type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

type SyncContext = {
  tx: Transaction;
  userId: number;
  language: LearningLanguage;
  /** Activity of every phrase in the request that the learner may use. */
  activityByPhraseId: Map<string, string | null>;
};

type ActionOf<T extends TodayAction["type"]> = Extract<
  TodayAction,
  { type: T }
>;

/** The date in the time zone that is furthest ahead, UTC+14. */
function getLatestDateOnEarth() {
  return new Date(Date.now() + 14 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function getPhraseIds(action: TodayAction) {
  if (action.type === "addPlan") return action.phraseIds;
  return "phraseId" in action ? [action.phraseId] : [];
}

const isReadyMade = and(
  isNull(activityPhrases.customActivityId),
  isNull(activityPhrases.userId),
);

function isVisibleTo(db: Database | Transaction, userId: number) {
  const own = db
    .select({ id: customActivities.id })
    .from(customActivities)
    .where(eq(customActivities.userId, userId));
  return or(
    isReadyMade,
    inArray(activityPhrases.customActivityId, own),
    eq(activityPhrases.userId, userId),
  );
}

@Injectable()
export class TodayService implements OnModuleInit {
  private readonly logger = new Logger(TodayService.name);

  constructor(@InjectDrizzle() private readonly db: Database) {}

  /** Keeps the phrase table in step with the phrases written in the code. */
  async onModuleInit() {
    try {
      await this.savePhraseDataset();
    } catch (error) {
      this.logger.error(
        "Could not save the phrases. Run `pnpm -F api db:migrate`, then restart.",
        error instanceof Error ? error.stack : error,
      );
    }
  }

  /** The ready-made phrases and those written for this learner. */
  async getPhrases(
    userId: number,
    language: LearningLanguage,
  ): Promise<ActivityPhrase[]> {
    const rows = await this.db
      .select()
      .from(activityPhrases)
      .where(
        and(
          eq(activityPhrases.language, language),
          eq(activityPhrases.isActive, true),
          isVisibleTo(this.db, userId),
        ),
      )
      .orderBy(asc(activityPhrases.activityId), asc(activityPhrases.sortOrder));

    return rows.map(toActivityPhrase);
  }

  /** Applies what the learner did, in order, and returns where they are now. */
  sync(
    userId: number,
    { language, actions }: TodaySyncRequest,
  ): Promise<TodayState> {
    return this.db.transaction(async (tx) => {
      const context: SyncContext = {
        tx,
        userId,
        language,
        activityByPhraseId: await this.findPhrases(
          tx,
          userId,
          language,
          actions,
        ),
      };
      const latestDate = getLatestDateOnEarth();
      for (const action of actions) {
        // A device clock set to the future must not earn a streak.
        if ("date" in action && action.date > latestDate) {
          continue;
        }
        await this.apply(context, action);
      }
      return this.getState(context);
    });
  }

  private async savePhraseDataset() {
    const { id: _id, ...columns } = getColumns(activityPhrases);
    const changes = Object.fromEntries(
      Object.entries(columns).map(([key, column]) => [
        key,
        sql`excluded.${sql.identifier(column.name)}`,
      ]),
    );
    await this.db.transaction(async (tx) => {
      await tx
        .insert(activityPhrases)
        .values(PHRASE_DATASET)
        .onConflictDoUpdate({ target: activityPhrases.id, set: changes });
      // Cards and plans may still point at a phrase that was taken out.
      await tx
        .update(activityPhrases)
        .set({ isActive: false })
        .where(
          and(
            isReadyMade,
            notInArray(
              activityPhrases.id,
              PHRASE_DATASET.map(({ id }) => id),
            ),
          ),
        );
    });
  }

  private async findPhrases(
    tx: Transaction,
    userId: number,
    language: LearningLanguage,
    actions: TodayAction[],
  ) {
    const ids = [...new Set(actions.flatMap(getPhraseIds))];
    if (ids.length === 0) {
      return new Map<string, string | null>();
    }
    const rows = await tx
      .select({
        id: activityPhrases.id,
        activityId: activityPhrases.activityId,
      })
      .from(activityPhrases)
      .where(
        and(
          eq(activityPhrases.language, language),
          inArray(activityPhrases.id, ids),
          isVisibleTo(tx, userId),
        ),
      );
    return new Map(rows.map((row) => [row.id, row.activityId]));
  }

  /** An action that no longer makes sense is skipped, so the rest still count. */
  private async apply(context: SyncContext, action: TodayAction) {
    switch (action.type) {
      case "addPlan":
        return this.addPlan(context, action);
      case "removePlan":
        return this.removePlan(context, action);
      case "closePlans":
        return this.closePlans(context, action);
      case "setUsed":
        return this.setUsed(context, action);
      case "review":
        return this.review(context, action);
      case "saveWord":
        return this.saveWord(context, action);
      case "unsaveWord":
        return this.unsaveWord(context, action);
      case "markKnown":
        return this.changeCard(
          context,
          action.phraseId,
          scheduleStage(LAST_REVIEW_STAGE, action.date),
        );
      case "relearn":
        return this.changeCard(context, action.phraseId, {
          stage: 0,
          dueOn: action.date,
        });
    }
  }

  private async addPlan(
    { tx, userId, language, activityByPhraseId }: SyncContext,
    { date, activityId, phraseIds }: ActionOf<"addPlan">,
  ) {
    const ids = [...new Set(phraseIds)].filter(
      (id) => activityByPhraseId.get(id) === activityId,
    );
    if (ids.length === 0) {
      return;
    }
    const [plan] = await tx
      .insert(dayPlans)
      .values({ userId, language, date, activityId })
      .onConflictDoNothing()
      .returning({ id: dayPlans.id });
    if (!plan) {
      return;
    }
    await tx.insert(dayPlanPhrases).values(
      ids.map((phraseId, sortOrder) => ({
        planId: plan.id,
        phraseId,
        sortOrder,
      })),
    );
    await this.addCards(tx, userId, ids, date);
  }

  /** A word that was removed before starts over. */
  private async addCards(
    tx: Transaction,
    userId: number,
    phraseIds: string[],
    dueOn: string,
  ) {
    await tx
      .insert(phraseCards)
      .values(phraseIds.map((phraseId) => ({ userId, phraseId, dueOn })))
      .onConflictDoUpdate({
        target: [phraseCards.userId, phraseCards.phraseId],
        set: { removedAt: null, stage: 0, dueOn, createdAt: sql`now()` },
        setWhere: isNotNull(phraseCards.removedAt),
      });
  }

  private async changeCard(
    { tx, userId }: SyncContext,
    phraseId: string,
    change: Partial<typeof phraseCards.$inferInsert>,
  ) {
    await tx
      .update(phraseCards)
      .set(change)
      .where(
        and(
          eq(phraseCards.userId, userId),
          eq(phraseCards.phraseId, phraseId),
          isNull(phraseCards.removedAt),
        ),
      );
  }

  private async removePlan(
    { tx, userId, language }: SyncContext,
    { date, activityId }: ActionOf<"removePlan">,
  ) {
    const [plan] = await tx
      .select({ id: dayPlans.id })
      .from(dayPlans)
      .where(
        and(
          eq(dayPlans.userId, userId),
          eq(dayPlans.language, language),
          eq(dayPlans.date, date),
          eq(dayPlans.activityId, activityId),
        ),
      );
    if (!plan) {
      return;
    }
    const phrases = await tx
      .select({ id: dayPlanPhrases.phraseId })
      .from(dayPlanPhrases)
      .where(eq(dayPlanPhrases.planId, plan.id));
    await tx.delete(dayPlans).where(eq(dayPlans.id, plan.id));

    // A plan picked by mistake leaves no cards behind, unless they were
    // reviewed or came with another plan too.
    const otherPlans = tx
      .select({ planId: dayPlanPhrases.planId })
      .from(dayPlanPhrases)
      .innerJoin(dayPlans, eq(dayPlans.id, dayPlanPhrases.planId))
      .where(
        and(
          eq(dayPlans.userId, userId),
          eq(dayPlanPhrases.phraseId, phraseCards.phraseId),
        ),
      );
    await tx.delete(phraseCards).where(
      and(
        eq(phraseCards.userId, userId),
        inArray(
          phraseCards.phraseId,
          phrases.map(({ id }) => id),
        ),
        this.isNotReviewed(tx),
        notExists(otherPlans),
      ),
    );
  }

  private async closePlans(
    { tx, userId, language }: SyncContext,
    { before }: ActionOf<"closePlans">,
  ) {
    await tx
      .update(dayPlans)
      .set({ followedUp: true })
      .where(
        and(
          eq(dayPlans.userId, userId),
          eq(dayPlans.language, language),
          lt(dayPlans.date, before),
        ),
      );
  }

  private async setUsed(
    { tx, userId, activityByPhraseId }: SyncContext,
    { phraseId, used, date }: ActionOf<"setUsed">,
  ) {
    if (!activityByPhraseId.has(phraseId)) {
      return;
    }
    if (used) {
      await tx
        .insert(usedPhrases)
        .values({ userId, phraseId, usedOn: date })
        .onConflictDoNothing();
      return;
    }
    await tx
      .delete(usedPhrases)
      .where(
        and(eq(usedPhrases.userId, userId), eq(usedPhrases.phraseId, phraseId)),
      );
  }

  private async review(
    { tx, userId, activityByPhraseId }: SyncContext,
    { phraseId, rating, date }: ActionOf<"review">,
  ) {
    if (!activityByPhraseId.has(phraseId)) {
      return;
    }
    const [card] = await tx
      .select({ id: phraseCards.id, stage: phraseCards.stage })
      .from(phraseCards)
      .where(
        and(
          eq(phraseCards.userId, userId),
          eq(phraseCards.phraseId, phraseId),
          isNull(phraseCards.removedAt),
        ),
      )
      .for("update");
    if (!card) {
      return;
    }
    const saved = await tx
      .insert(phraseReviews)
      .values({ cardId: card.id, reviewedOn: date, rating })
      .onConflictDoNothing()
      .returning({ cardId: phraseReviews.cardId });
    // A word that started over today may already have a review from today.
    if (saved.length > 0 || card.stage === 0) {
      await tx
        .update(phraseCards)
        .set(scheduleReview(card.stage, rating, date))
        .where(eq(phraseCards.id, card.id));
    }
  }

  private async saveWord(
    context: SyncContext,
    { phraseId, date }: ActionOf<"saveWord">,
  ) {
    const { tx, userId, activityByPhraseId } = context;
    if (!activityByPhraseId.has(phraseId)) {
      await this.copyLookup(context, phraseId);
    }
    if (activityByPhraseId.get(phraseId) !== null) {
      return;
    }
    await this.addCards(tx, userId, [phraseId], date);
  }

  private async unsaveWord(
    context: SyncContext,
    { phraseId }: ActionOf<"unsaveWord">,
  ) {
    await this.changeCard(context, phraseId, { removedAt: new Date() });
  }

  private async copyLookup(
    { tx, userId, language, activityByPhraseId }: SyncContext,
    phraseId: string,
  ) {
    const [found] = await tx
      .select({
        headword: wordLookups.headword,
        pronunciation: wordLookups.pronunciation,
        meaning: wordLookups.meaning,
        wordIndexes: wordLookups.wordIndexes,
        text: sentences.text,
        translation: sentences.translation,
        readingTitle: readings.title,
      })
      .from(wordLookups)
      .innerJoin(sentences, eq(sentences.id, wordLookups.sentenceId))
      .innerJoin(readings, eq(readings.id, sentences.readingId))
      .where(and(eq(wordLookups.id, phraseId), eq(readings.userId, userId)));
    if (!found?.meaning || !found.translation) {
      return;
    }
    const phrase = {
      id: phraseId,
      language,
      userId,
      readingTitle: found.readingTitle,
      text: found.headword,
      pronunciation: found.pronunciation,
      meaning: found.meaning,
      exampleText: found.text,
      exampleTranslation: found.translation,
      exampleSpans: toPhraseSpans(
        found.text,
        splitWords(found.text),
        found.wordIndexes,
      ),
      sortOrder: 0,
    };
    await tx.insert(activityPhrases).values(phrase).onConflictDoNothing();
    activityByPhraseId.set(phraseId, null);
  }

  private isNotReviewed(tx: Transaction) {
    return notExists(
      tx
        .select({ cardId: phraseReviews.cardId })
        .from(phraseReviews)
        .where(eq(phraseReviews.cardId, phraseCards.id)),
    );
  }

  private async getState({
    tx,
    userId,
    language,
  }: SyncContext): Promise<TodayState> {
    const activities = await tx
      .select({
        id: customActivities.id,
        title: customActivities.title,
        emoji: customActivities.emoji,
      })
      .from(customActivities)
      .where(
        and(
          eq(customActivities.userId, userId),
          eq(customActivities.language, language),
        ),
      )
      .orderBy(desc(customActivities.createdAt));

    const plans = await tx
      .select({
        id: dayPlans.id,
        date: dayPlans.date,
        activityId: dayPlans.activityId,
        phraseId: dayPlanPhrases.phraseId,
      })
      .from(dayPlans)
      .innerJoin(dayPlanPhrases, eq(dayPlanPhrases.planId, dayPlans.id))
      .where(
        and(
          eq(dayPlans.userId, userId),
          eq(dayPlans.language, language),
          eq(dayPlans.followedUp, false),
        ),
      )
      .orderBy(asc(dayPlans.id), asc(dayPlanPhrases.sortOrder));

    const used = await tx
      .select({ phraseId: usedPhrases.phraseId })
      .from(usedPhrases)
      .innerJoin(activityPhrases, eq(activityPhrases.id, usedPhrases.phraseId))
      .where(
        and(
          eq(usedPhrases.userId, userId),
          eq(activityPhrases.language, language),
        ),
      );

    const cards = await tx
      .select({
        phraseId: phraseCards.phraseId,
        stage: phraseCards.stage,
        dueOn: phraseCards.dueOn,
        learnedOn: min(phraseReviews.reviewedOn),
      })
      .from(phraseCards)
      .innerJoin(activityPhrases, eq(activityPhrases.id, phraseCards.phraseId))
      .leftJoin(phraseReviews, eq(phraseReviews.cardId, phraseCards.id))
      .where(
        and(
          eq(phraseCards.userId, userId),
          eq(activityPhrases.language, language),
          isNull(phraseCards.removedAt),
        ),
      )
      .groupBy(phraseCards.id)
      .orderBy(desc(phraseCards.createdAt), desc(phraseCards.id));

    const reviewDays = await tx
      .selectDistinct({ date: phraseReviews.reviewedOn })
      .from(phraseReviews)
      .innerJoin(phraseCards, eq(phraseCards.id, phraseReviews.cardId))
      .where(eq(phraseCards.userId, userId))
      .orderBy(desc(phraseReviews.reviewedOn));

    const planById = new Map<number, TodayState["plans"][number]>();
    for (const { id, date, activityId, phraseId } of plans) {
      const plan = planById.get(id) ?? {
        date,
        activityId: activityId as AnyActivityId,
        phraseIds: [],
      };
      plan.phraseIds.push(phraseId);
      planById.set(id, plan);
    }

    return {
      activities: activities.map(({ id, ...activity }) => ({
        ...activity,
        id: `custom-${id}` as const,
      })),
      plans: [...planById.values()],
      usedPhraseIds: used.map(({ phraseId }) => phraseId),
      cards: cards.map((card) => ({
        ...card,
        status: getCardStatus(card.stage),
      })),
      streak: getLatestRun(reviewDays.map(({ date }) => date)),
    };
  }
}
