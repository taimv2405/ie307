import { z } from "zod";
import type { CardPaper, CardPattern } from "./name-card.js";
import { chatPartnerSchema } from "./partner.js";

// Learners climb Mt. Fuji with the points of their games, exams and chats. At
// the summit they go on into the sky or down to the sea.

export const CLIMB_FLOORS = [
  "fuji",
  "clouds",
  "river",
  "reef",
  "palace",
] as const;
export const climbFloorSchema = z.enum(CLIMB_FLOORS);
export type ClimbFloor = z.infer<typeof climbFloorSchema>;

/** Both ways start on Mt. Fuji. */
export const CLIMB_ROUTES = {
  sky: ["fuji", "clouds", "river"],
  sea: ["fuji", "reef", "palace"],
} as const satisfies Record<string, readonly ClimbFloor[]>;
export type ClimbRoute = keyof typeof CLIMB_ROUTES;

/** 闘 games, 学 studying and 縁 meeting people. */
export const CLIMB_LANTERNS = ["duel", "study", "bond"] as const;
export type ClimbLantern = (typeof CLIMB_LANTERNS)[number];

export const CLIMB_STATIONS = 10;
/** The bridge of the river is built from both of its sides. */
export const BRIDGE_SPANS = 7;

type FloorRule = {
  /** From its foot to its top. */
  points: number;
  /** What lights each lantern at the gate. */
  lanterns: Record<ClimbLantern, number>;
  /** For the name card, once the gate is behind the learner. */
  reward:
    | { kind: "paper"; id: Exclude<CardPaper, "cover"> }
    | { kind: "pattern"; id: CardPattern };
};

export const CLIMB_RULES: Record<ClimbFloor, FloorRule> = {
  fuji: {
    points: 120,
    lanterns: { duel: 3, study: 1, bond: 2 },
    reward: { kind: "paper", id: "unkai" },
  },
  clouds: {
    points: 240,
    lanterns: { duel: 5, study: 2, bond: 3 },
    reward: { kind: "pattern", id: "hoshi" },
  },
  river: {
    points: 400,
    // The third one is lit by the bridge.
    lanterns: { duel: 7, study: 3, bond: BRIDGE_SPANS },
    reward: { kind: "paper", id: "amanogawa" },
  },
  reef: {
    points: 240,
    lanterns: { duel: 5, study: 2, bond: 3 },
    reward: { kind: "pattern", id: "awa" },
  },
  palace: {
    points: 400,
    lanterns: { duel: 7, study: 3, bond: 4 },
    reward: { kind: "paper", id: "ryugu" },
  },
};

export const CLIMB_POINTS = {
  win: 10,
  draw: 5,
  loss: 3,
  /** A first conversation with someone, once both have written. */
  talk: 5,
  /** A passed mock exam, each paper once a week. */
  exam: 15,
} as const;
export type ClimbSource = keyof typeof CLIMB_POINTS;

/** More games against the same learner on one day give nothing. */
export const MAX_GAMES_WITH_ONE = 3;
export const MAX_TALKS_PER_DAY = 5;

/** The floor that `floor` is reached from. */
export function getFloorBefore(floor: ClimbFloor): ClimbFloor | null {
  for (const route of Object.values(CLIMB_ROUTES)) {
    const index = (route as readonly ClimbFloor[]).indexOf(floor);
    if (index > 0) return route[index - 1];
  }
  return null;
}

export function getFloorsAfter(floor: ClimbFloor): ClimbFloor[] {
  return CLIMB_FLOORS.filter((next) => getFloorBefore(next) === floor);
}

/** How many of the ten stations are behind someone with these points. */
export function getStation(floor: ClimbFloor, points: number): number {
  const step = CLIMB_RULES[floor].points / CLIMB_STATIONS;
  return Math.min(CLIMB_STATIONS, Math.floor(points / step));
}

const countSchema = z.number().int().nonnegative();

/** Where someone is on the climb. */
export const climbSpotSchema = z.object({
  floor: climbFloorSchema,
  /** Of this floor alone; what is over its top counts for the next one. */
  points: countSchema,
});
export type ClimbSpot = z.infer<typeof climbSpotSchema>;

const lanternCountsSchema = z.object({
  duel: countSchema,
  study: countSchema,
  bond: countSchema,
} satisfies Record<ClimbLantern, typeof countSchema>);
export type LanternCounts = z.infer<typeof lanternCountsSchema>;

/** Whether the way on is open, from the top of `floor`. */
export function isGateOpen(
  { floor, points }: ClimbSpot,
  counts: LanternCounts,
): boolean {
  const rule = CLIMB_RULES[floor];
  return (
    points >= rule.points &&
    CLIMB_LANTERNS.every((id) => counts[id] >= rule.lanterns[id])
  );
}

/** Skips what an older app does not know, like a floor added later. */
function knownOnly<T extends z.ZodType>(schema: T) {
  return z.array(z.unknown()).transform((items) =>
    items.flatMap((item): z.infer<T>[] => {
      const known = schema.safeParse(item);
      return known.success ? [known.data] : [];
    }),
  );
}

export const climberSchema = climbSpotSchema.extend({
  partner: chatPartnerSchema,
  isFriend: z.boolean(),
});
export type Climber = z.infer<typeof climberSchema>;

export const climbBridgeSchema = z.object({
  partner: chatPartnerSchema,
  mine: countSchema,
  theirs: countSchema,
});
export type ClimbBridge = z.infer<typeof climbBridgeSchema>;

export const climbResponseSchema = climbSpotSchema.extend({
  total: countSchema,
  /** Every floor the learner has been on. */
  floors: knownOnly(climbSpotSchema.extend({ isCleared: z.boolean() })),
  /** Towards the gate of the floor they are on. */
  lanterns: lanternCountsSchema,
  week: z.object({
    points: countSchema,
    /** Null until the first point of the week. */
    rank: z.number().int().positive().nullable(),
    endsAt: z.string(),
  }),
  /** Friends, and the learners who are closest on the same floor. */
  climbers: knownOnly(climberSchema),
  bridge: climbBridgeSchema.nullable(),
});
export type ClimbResponse = z.infer<typeof climbResponseSchema>;

export const goToFloorRequestSchema = z.object({ floor: climbFloorSchema });
export type GoToFloorRequest = z.infer<typeof goToFloorRequestSchema>;

export const buildBridgeRequestSchema = z.object({
  partnerId: z.number().int().positive(),
});
export type BuildBridgeRequest = z.infer<typeof buildBridgeRequestSchema>;

export const LEADERBOARD_SCOPES = ["friends", "world"] as const;
export const leaderboardScopeSchema = z.enum(LEADERBOARD_SCOPES);
export type LeaderboardScope = z.infer<typeof leaderboardScopeSchema>;

export const weekEntrySchema = z.object({
  rank: z.number().int().positive(),
  points: countSchema,
  partner: chatPartnerSchema,
  /** Null for a floor that this app does not know. */
  spot: climbSpotSchema.nullable().catch(null),
  isMe: z.boolean(),
});
export type WeekEntry = z.infer<typeof weekEntrySchema>;

export const weekBoardResponseSchema = z.object({
  scope: leaderboardScopeSchema,
  startsAt: z.string(),
  endsAt: z.string(),
  entries: z.array(weekEntrySchema),
  /** Also when it is too far down to be among the entries. */
  me: weekEntrySchema.nullable(),
  /** How many have points this week. */
  climberCount: countSchema,
  lastWeek: z
    .object({
      winners: z.array(weekEntrySchema),
      myRank: z.number().int().positive().nullable(),
      climberCount: countSchema,
    })
    .nullable(),
});
export type WeekBoardResponse = z.infer<typeof weekBoardResponseSchema>;

// Tanabata wishes: one line of Japanese on a strip of paper by the river.

export const WISH_COLORS = [
  "pink",
  "yellow",
  "green",
  "blue",
  "white",
] as const;
export type WishColor = (typeof WISH_COLORS)[number];

export const MAX_WISH_LENGTH = 24;

/**
 * Japanese only, with some hiragana, and no room for a phone number: strangers
 * read it.
 */
export const wishTextSchema = z
  .string()
  .trim()
  .min(3)
  .max(MAX_WISH_LENGTH)
  .regex(
    /^[\u3005-\u3007\u3041-\u3096\u30a1-\u30ff\u3400-\u4dbf\u4e00-\u9fff\u3000-\u3002\u300c-\u300f\uff01\uff1f!?~\uff5e\u301cN0-9 ]+$/,
  )
  .regex(/[\u3041-\u3096]/)
  .refine((text) => (text.match(/\d/g)?.length ?? 0) <= 4);

export const climbWishSchema = z.object({
  id: z.number().int(),
  text: z.string().min(1),
  color: z.enum(WISH_COLORS).catch("white"),
  author: chatPartnerSchema,
});
export type ClimbWish = z.infer<typeof climbWishSchema>;

export const climbWishesResponseSchema = z.object({
  mine: climbWishSchema.nullable(),
  /** By others, in the order they hang. */
  wishes: z.array(climbWishSchema),
});
export type ClimbWishesResponse = z.infer<typeof climbWishesResponseSchema>;

export const hangWishRequestSchema = z.object({
  text: wishTextSchema,
  color: z.enum(WISH_COLORS),
});
export type HangWishRequest = z.infer<typeof hangWishRequestSchema>;

export const climbEventSchemas = [
  z.object({
    /** The learner got points. */
    type: z.literal("climb"),
    source: z.enum(["win", "draw", "loss", "talk", "exam"]),
    earned: z.number().int().positive(),
    spot: climbSpotSchema,
    /** Whether these points brought them to another station. */
    isNewStation: z.boolean(),
    /** Words of `CLIMB_WORDS` found on the way, by station. */
    wordStations: z.array(z.number().int().positive()),
  }),
  z.object({
    /** A friend is ahead now. */
    type: z.literal("overtaken"),
    partner: chatPartnerSchema,
    spot: climbSpotSchema,
    /** They are a floor ahead instead of a few stations. */
    isNextFloor: z.boolean(),
  }),
  z.object({
    /** A friend picked the learner to build the bridge with. */
    type: z.literal("bridge"),
    partner: chatPartnerSchema,
  }),
] as const;

/** The floors that have to be behind someone who uses this paper and pattern. */
export function getFloorsForCard(card: {
  paper: CardPaper;
  pattern: CardPattern | null;
}): ClimbFloor[] {
  return CLIMB_FLOORS.filter((floor) => {
    const { reward } = CLIMB_RULES[floor];
    return card[reward.kind] === reward.id;
  });
}
