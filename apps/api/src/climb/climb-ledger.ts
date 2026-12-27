import {
  CLIMB_POINTS,
  CLIMB_RULES,
  CLIMB_WORDS,
  type ClimbFloor,
  type ClimbSource,
  type ClimbSpot,
  getDayKey,
  getFloorBefore,
  getFloorsAfter,
  getStation,
  isGateOpen,
  isHiddenFloor,
  type LanternCounts,
  MAX_GAMES_WITH_ONE,
  MAX_TALKS_PER_DAY,
} from "@ie307/contracts";
import {
  and,
  asc,
  count,
  eq,
  gte,
  inArray,
  lt,
  notExists,
  or,
  sql,
} from "drizzle-orm";
import type { Database } from "../db/relations.js";
import {
  activityPhrases,
  climbers,
  climbFloors,
  climbPoints,
  examAttempts,
  gameResults,
  phraseCards,
} from "../db/schema.js";
import { getFirstTalks } from "../social/city-stamps.js";
import { countSpans } from "./climb-bridge.js";
import { addDays, getDayStart, getWeekStart } from "./climb-calendar.js";

export type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

const GAME_SOURCES = ["win", "draw", "loss"] as const;
const FOREVER_AGO = new Date(0);

/** Shown as where the word came from in the learner's cards. */
const WORD_TITLES: Partial<Record<ClimbFloor, string>> = {
  clouds: "Biển mây 雲海",
  reef: "Rạn san hô 珊瑚の海",
  ship: "Tàu đắm 沈没船",
  ruins: "Thành cổ chìm 海底遺跡",
  deep: "Biển sâu 深海",
  volcano: "Núi lửa đáy biển 海底火山",
  trench: "Rãnh Nhật Bản 日本海溝",
  catfish: "Cá trê động đất 大鯰",
  roots: "Cõi Rễ 根の国",
  terminus: "Ga đáy biển 海底駅",
};

type Entry = {
  key: string;
  source: ClimbSource | "left";
  partnerId: number | null;
  earnedAt: Date;
};

/** Points that moved someone up. */
export type ClimbStep = {
  userId: number;
  source: ClimbSource;
  earned: number;
  earnedAt: Date;
  before: ClimbSpot;
  after: ClimbSpot;
  wordStations: number[];
};

export type FloorRow = typeof climbFloors.$inferSelect;

export async function getFloorRow(
  tx: Transaction,
  userId: number,
  floor: ClimbFloor,
): Promise<FloorRow | undefined> {
  const [row] = await tx
    .select()
    .from(climbFloors)
    .where(and(eq(climbFloors.userId, userId), eq(climbFloors.floor, floor)));
  return row;
}

/** Puts the words of the stations between two points into the cards. */
export async function collectWords(
  tx: Transaction,
  userId: number,
  { floor, points }: ClimbSpot,
  from: number,
): Promise<number[]> {
  const words = CLIMB_WORDS[floor];
  if (!words) return [];
  const first = getStation(floor, from) + 1;
  const found = words
    .map((word, index) => ({ word, station: index + 1 }))
    .filter(
      ({ station }) => station >= first && station <= getStation(floor, points),
    );
  if (found.length === 0) return [];

  const rows = found.map(({ word, station }) => {
    const start = word.example.indexOf(word.text);
    return {
      id: `climb-${userId}-${floor}-${station}`,
      language: "ja" as const,
      userId,
      readingTitle: WORD_TITLES[floor] ?? null,
      text: word.text,
      pronunciation: word.reading,
      meaning: word.vi,
      exampleText: word.example,
      exampleTranslation: word.exampleVi,
      exampleSpans: [{ start, end: start + word.text.length }],
      sortOrder: station,
    };
  });
  await tx.insert(activityPhrases).values(rows).onConflictDoNothing();
  const dueOn = getDayKey(new Date());
  await tx
    .insert(phraseCards)
    .values(rows.map(({ id }) => ({ userId, phraseId: id, dueOn })))
    .onConflictDoNothing();
  return found.map(({ station }) => station);
}

async function countEntries(
  tx: Transaction,
  userId: number,
  { source, partnerId, earnedAt }: Entry,
): Promise<number> {
  const today = getDayStart(earnedAt);
  const [{ total }] = await tx
    .select({ total: count() })
    .from(climbPoints)
    .where(
      and(
        eq(climbPoints.userId, userId),
        gte(climbPoints.earnedAt, today),
        lt(climbPoints.earnedAt, addDays(today, 1)),
        source === "talk"
          ? eq(climbPoints.source, "talk")
          : and(
              inArray(climbPoints.source, [...GAME_SOURCES]),
              partnerId === null
                ? sql`${climbPoints.partnerId} is null`
                : eq(climbPoints.partnerId, partnerId),
            ),
      ),
    );
  return total;
}

/** Counts something once, and moves the learner up by what it is worth. */
async function countOnce(
  tx: Transaction,
  userId: number,
  entry: Entry,
): Promise<ClimbStep | null> {
  const { source } = entry;
  let earned = source === "left" ? 0 : CLIMB_POINTS[source];
  if (source === "talk") {
    // Not written down, so that it can still count on another day.
    if ((await countEntries(tx, userId, entry)) >= MAX_TALKS_PER_DAY) {
      return null;
    }
  } else if (source !== "exam" && source !== "left") {
    if ((await countEntries(tx, userId, entry)) >= MAX_GAMES_WITH_ONE) {
      earned = 0;
    }
  }

  const [added] = await tx
    .insert(climbPoints)
    .values({ userId, ...entry, points: earned })
    .onConflictDoNothing()
    .returning({ key: climbPoints.key });
  if (!added || earned === 0 || source === "left") return null;

  const [{ floor }] = await tx
    .select({ floor: climbers.floor })
    .from(climbers)
    .where(eq(climbers.userId, userId));
  const [{ points }] = await tx
    .update(climbFloors)
    .set({ points: sql`${climbFloors.points} + ${earned}` })
    .where(and(eq(climbFloors.userId, userId), eq(climbFloors.floor, floor)))
    .returning({ points: climbFloors.points });

  const before = { floor, points: points - earned };
  const after = { floor, points };
  return {
    userId,
    source,
    earned,
    earnedAt: entry.earnedAt,
    before,
    after,
    wordStations: await collectWords(tx, userId, after, before.points),
  };
}

async function getUncountedGames(
  tx: Transaction,
  userId: number,
): Promise<Entry[]> {
  const key = sql<string>`'game:' || ${gameResults.id}::text`;
  const rows = await tx
    .select()
    .from(gameResults)
    .where(
      and(
        or(
          eq(gameResults.playerAId, userId),
          eq(gameResults.playerBId, userId),
        ),
        notExists(
          tx
            .select({ key: climbPoints.key })
            .from(climbPoints)
            .where(
              and(eq(climbPoints.userId, userId), eq(climbPoints.key, key)),
            ),
        ),
      ),
    )
    .orderBy(asc(gameResults.createdAt));
  return rows.map((row) => {
    const hasWon = row.winnerId === userId;
    return {
      key: `game:${row.id}`,
      source:
        row.winnerId === null
          ? "draw"
          : hasWon
            ? "win"
            : row.endReason === "left"
              ? "left"
              : "loss",
      partnerId: row.playerAId === userId ? row.playerBId : row.playerAId,
      earnedAt: row.createdAt,
    };
  });
}

async function getPassedExams(
  tx: Transaction,
  userId: number,
  since: Date,
): Promise<Entry[]> {
  const rows = await tx
    .select({
      paperId: examAttempts.paperId,
      level: examAttempts.level,
      completedAt: examAttempts.completedAt,
    })
    .from(examAttempts)
    .where(
      and(
        eq(examAttempts.userId, userId),
        eq(examAttempts.mode, "mock"),
        eq(examAttempts.passed, true),
        gte(examAttempts.completedAt, since),
      ),
    )
    .orderBy(asc(examAttempts.completedAt));
  return rows.map(({ paperId, level, completedAt }) => ({
    key: `exam:${paperId ?? level}:${getDayKey(getWeekStart(completedAt))}`,
    source: "exam",
    partnerId: null,
    earnedAt: completedAt,
  }));
}

function toTalk(partnerId: number, earnedAt: Date): Entry {
  return { key: `talk:${partnerId}`, source: "talk", partnerId, earnedAt };
}

/** Whether a conversation with them has been counted. */
export async function hasTalked(
  db: Database | Transaction,
  userId: number,
  partnerId: number,
): Promise<boolean> {
  const { key } = toTalk(partnerId, FOREVER_AGO);
  const [known] = await db
    .select({ key: climbPoints.key })
    .from(climbPoints)
    .where(and(eq(climbPoints.userId, userId), eq(climbPoints.key, key)));
  return known !== undefined;
}

/**
 * Runs `work` for someone on the climb while nothing else can change it. The
 * first time, everything they did before the climb existed is counted.
 */
async function withClimber<T>(
  db: Database,
  userId: number,
  work: (tx: Transaction) => Promise<T>,
): Promise<T> {
  return db.transaction(async (tx) => {
    const [joined] = await tx
      .insert(climbers)
      .values({ userId, floor: "fuji" })
      .onConflictDoNothing()
      .returning();
    if (joined) {
      await tx
        .insert(climbFloors)
        .values({ userId, floor: "fuji", enteredAt: FOREVER_AGO });
      const talks = await getFirstTalks(tx, userId);
      const history = [
        ...(await getUncountedGames(tx, userId)),
        ...(await getPassedExams(tx, userId, FOREVER_AGO)),
        ...[...talks].map(([id, talkedAt]) => toTalk(id, talkedAt)),
      ].sort((a, b) => a.earnedAt.getTime() - b.earnedAt.getTime());
      for (const entry of history) await countOnce(tx, userId, entry);
    } else {
      await tx
        .select({ userId: climbers.userId })
        .from(climbers)
        .where(eq(climbers.userId, userId))
        .for("update");
    }
    return work(tx);
  });
}

/**
 * Counts what is new since the last time: games and exams, and the chat that
 * just got a message.
 */
export async function collectPoints(
  db: Database,
  userId: number,
  chat?: { roomId: string; partnerId: number },
): Promise<ClimbStep[]> {
  return withClimber(db, userId, async (tx) => {
    const now = new Date();
    const entries = chat
      ? []
      : [
          ...(await getUncountedGames(tx, userId)),
          ...(await getPassedExams(tx, userId, getWeekStart(now))),
        ];
    if (chat && !(await hasTalked(tx, userId, chat.partnerId))) {
      const talks = await getFirstTalks(tx, userId, { roomId: chat.roomId });
      if (talks.has(chat.partnerId)) entries.push(toTalk(chat.partnerId, now));
    }

    const steps: ClimbStep[] = [];
    for (const entry of entries) {
      const step = await countOnce(tx, userId, entry);
      if (step) steps.push(step);
    }
    return steps;
  });
}

/** What lights the lanterns of a floor, counted since the learner got there. */
export async function countLanterns(
  tx: Database | Transaction,
  { userId, floor, enteredAt }: FloorRow,
  isVirtual: (userId: number) => boolean,
): Promise<LanternCounts> {
  const rows = await tx
    .select({ source: climbPoints.source, total: count() })
    .from(climbPoints)
    .where(
      and(
        eq(climbPoints.userId, userId),
        gte(climbPoints.earnedAt, enteredAt),
        sql`${climbPoints.points} > 0`,
      ),
    )
    .groupBy(climbPoints.source);
  const of = (source: ClimbSource) =>
    rows.find((row) => row.source === source)?.total ?? 0;
  async function countBonds() {
    if (floor === "river") return countSpans(tx, userId, isVirtual);
    // Nobody has new people to meet for that long, so old friends count too.
    if (isHiddenFloor(floor)) {
      return (await getFirstTalks(tx, userId, { since: enteredAt })).size;
    }
    return of("talk");
  }
  return {
    duel: of("win"),
    study: of("exam"),
    bond: await countBonds(),
  };
}

export type GoResult =
  | { status: "locked" }
  | { status: "same" }
  | {
      status: "moved";
      before: ClimbSpot;
      after: ClimbSpot;
      isFirstTime: boolean;
    };

/**
 * Takes the learner to another floor: through the gate of the one before it,
 * or to any one they know, up or down. Points over the top of a cleared floor
 * go along, so nothing they earn while they are back there is lost.
 */
export async function goToFloor(
  db: Database,
  userId: number,
  floor: ClimbFloor,
  isVirtual: (userId: number) => boolean,
): Promise<GoResult> {
  return withClimber(db, userId, async (tx): Promise<GoResult> => {
    const [climber] = await tx
      .select()
      .from(climbers)
      .where(eq(climbers.userId, userId));
    if (climber.floor === floor) return { status: "same" };

    const origin = (await getFloorRow(tx, userId, climber.floor))!;
    const known = await getFloorRow(tx, userId, floor);
    const cleared = origin.clearedAt ? [origin] : [];
    if (!known) {
      const below = getFloorBefore(floor);
      const gate = below && (await getFloorRow(tx, userId, below));
      if (!gate) return { status: "locked" };

      if (!gate.clearedAt) {
        const lanterns = await countLanterns(tx, gate, isVirtual);
        if (!isGateOpen(gate, lanterns)) return { status: "locked" };
      }
      if (!cleared.some((row) => row.floor === gate.floor)) cleared.push(gate);
    }

    let extra = 0;
    for (const row of cleared) {
      const over = Math.max(0, row.points - CLIMB_RULES[row.floor].points);
      await clearFloor(tx, row, row.points - over);
      extra += over;
    }
    const [target] = await tx
      .insert(climbFloors)
      .values({ userId, floor, points: extra, enteredAt: new Date() })
      .onConflictDoUpdate({
        target: [climbFloors.userId, climbFloors.floor],
        set: { points: sql`${climbFloors.points} + ${extra}` },
      })
      .returning();
    await collectWords(tx, userId, target, target.points - extra);
    await tx.update(climbers).set({ floor }).where(eq(climbers.userId, userId));
    return {
      status: "moved",
      before: origin,
      after: target,
      isFirstTime: !known,
    };
  });
}

async function clearFloor(
  tx: Database | Transaction,
  { userId, floor, clearedAt }: FloorRow,
  points: number,
) {
  await tx
    .update(climbFloors)
    .set({ points, clearedAt: clearedAt ?? new Date() })
    .where(and(eq(climbFloors.userId, userId), eq(climbFloors.floor, floor)));
}

/**
 * The last floor of a way has no gate to walk through, so it counts as done as
 * soon as its lanterns are lit. Points over the top wait for the next floor.
 */
export async function clearLastFloor(
  db: Database,
  row: FloorRow,
  lanterns: LanternCounts,
): Promise<boolean> {
  if (
    row.clearedAt ||
    getFloorsAfter(row.floor).length > 0 ||
    !isGateOpen(row, lanterns)
  ) {
    return false;
  }
  await clearFloor(db, row, row.points);
  return true;
}
