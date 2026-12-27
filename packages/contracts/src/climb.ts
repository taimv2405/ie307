import { z } from "zod";
import type { AvatarFrameId, ProfileLook } from "./look.js";
import type { CardPaper, CardPattern, Season } from "./name-card.js";
import { chatPartnerSchema } from "./partner.js";

// Learners climb Mt. Fuji with the points of their games, exams and chats. At
// the summit they go on into the sky or down to the sea.

/**
 * Below the Dragon Palace, from the top down. Each of them is a surprise: the
 * app shows one only to those who have opened the gate above it.
 */
export const HIDDEN_FLOORS = [
  "ship",
  "ruins",
  "deep",
  "volcano",
  "trench",
  "dragon",
  "catfish",
  "roots",
  "terminus",
] as const;
export type HiddenFloor = (typeof HIDDEN_FLOORS)[number];

export const CLIMB_FLOORS = [
  "fuji",
  "clouds",
  "river",
  "reef",
  "palace",
  ...HIDDEN_FLOORS,
] as const;
export const climbFloorSchema = z.enum(CLIMB_FLOORS);
export type ClimbFloor = z.infer<typeof climbFloorSchema>;

/** Both ways start on Mt. Fuji. */
export const CLIMB_ROUTES = {
  sky: ["fuji", "clouds", "river"],
  sea: ["fuji", "reef", "palace", ...HIDDEN_FLOORS],
} as const satisfies Record<string, readonly ClimbFloor[]>;
export type ClimbRoute = keyof typeof CLIMB_ROUTES;

/** 闘 games, 学 studying and 縁 meeting people. */
export const CLIMB_LANTERNS = ["duel", "study", "bond"] as const;
export type ClimbLantern = (typeof CLIMB_LANTERNS)[number];

export const CLIMB_STATIONS = 10;
/** The bridge of the river is built from both of its sides. */
export const BRIDGE_SPANS = 7;

/** For the learner's profile: `season` is what falls over it. */
export type ClimbReward =
  | { kind: "paper"; id: Exclude<CardPaper, "cover"> }
  | { kind: "pattern"; id: CardPattern }
  | { kind: "frame"; id: AvatarFrameId }
  | { kind: "season"; id: Season };

type FloorRule = {
  /** From its foot to its top. At about 100 a week, 400 take a month. */
  points: number;
  /** What lights each lantern at the gate. */
  lanterns: Record<ClimbLantern, number>;
  /**
   * Theirs once the gate is behind them. A floor that takes longer gives more:
   * a month is worth a paper with its pattern, five weeks a frame, and from six
   * weeks on the frame moves.
   */
  rewards: readonly ClimbReward[];
};

export const CLIMB_RULES: Record<ClimbFloor, FloorRule> = {
  fuji: {
    points: 120,
    lanterns: { duel: 3, study: 1, bond: 2 },
    rewards: [{ kind: "paper", id: "unkai" }],
  },
  clouds: {
    points: 240,
    lanterns: { duel: 5, study: 2, bond: 3 },
    rewards: [{ kind: "pattern", id: "hoshi" }],
  },
  river: {
    points: 400,
    // The third one is lit by the bridge.
    lanterns: { duel: 7, study: 3, bond: BRIDGE_SPANS },
    rewards: [{ kind: "paper", id: "amanogawa" }],
  },
  reef: {
    points: 240,
    lanterns: { duel: 5, study: 2, bond: 3 },
    rewards: [{ kind: "pattern", id: "awa" }],
  },
  palace: {
    points: 400,
    lanterns: { duel: 7, study: 3, bond: 4 },
    rewards: [{ kind: "paper", id: "ryugu" }],
  },
  ship: {
    points: 420,
    lanterns: { duel: 8, study: 3, bond: 3 },
    rewards: [
      { kind: "paper", id: "kaizu" },
      { kind: "pattern", id: "ami" },
    ],
  },
  ruins: {
    points: 450,
    lanterns: { duel: 8, study: 4, bond: 3 },
    rewards: [
      { kind: "paper", id: "ishibumi" },
      { kind: "pattern", id: "raimon" },
    ],
  },
  deep: {
    points: 480,
    lanterns: { duel: 9, study: 4, bond: 3 },
    rewards: [
      { kind: "frame", id: "jellyfish" },
      { kind: "paper", id: "shinkai" },
    ],
  },
  volcano: {
    points: 520,
    lanterns: { duel: 9, study: 4, bond: 4 },
    rewards: [
      { kind: "frame", id: "volcano" },
      { kind: "paper", id: "yogan" },
    ],
  },
  trench: {
    points: 560,
    lanterns: { duel: 10, study: 5, bond: 4 },
    rewards: [
      { kind: "frame", id: "diver" },
      { kind: "paper", id: "naraku" },
    ],
  },
  dragon: {
    points: 600,
    lanterns: { duel: 10, study: 5, bond: 4 },
    rewards: [
      { kind: "frame", id: "ryujin" },
      { kind: "paper", id: "ryurin" },
      { kind: "pattern", id: "unryu" },
    ],
  },
  catfish: {
    points: 650,
    lanterns: { duel: 11, study: 5, bond: 5 },
    rewards: [
      { kind: "frame", id: "namazu" },
      { kind: "paper", id: "kaname" },
      { kind: "pattern", id: "jishin" },
    ],
  },
  roots: {
    points: 700,
    lanterns: { duel: 11, study: 6, bond: 5 },
    rewards: [
      { kind: "frame", id: "nenokuni" },
      { kind: "paper", id: "koke" },
      { kind: "pattern", id: "karakusa" },
    ],
  },
  terminus: {
    points: 800,
    lanterns: { duel: 12, study: 6, bond: 6 },
    rewards: [
      { kind: "season", id: "umiyuki" },
      { kind: "frame", id: "densha" },
      { kind: "paper", id: "kippu" },
      { kind: "pattern", id: "senro" },
    ],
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

/** Whether its name and picture stay a secret until the way there is open. */
export function isHiddenFloor(floor: ClimbFloor): floor is HiddenFloor {
  return (HIDDEN_FLOORS as readonly ClimbFloor[]).includes(floor);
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
    /** Whether the learner may hear which floor it is. */
    knowsFloor: z.boolean(),
  }),
  z.object({
    /** A friend picked the learner to build the bridge with. */
    type: z.literal("bridge"),
    partner: chatPartnerSchema,
  }),
] as const;

/** The floor that gives this, or null for what everyone may use. */
export function getFloorWith(
  kind: ClimbReward["kind"],
  id: string,
): ClimbFloor | null {
  const gives = (floor: ClimbFloor) =>
    CLIMB_RULES[floor].rewards.some(
      (reward) => reward.kind === kind && reward.id === id,
    );
  return CLIMB_FLOORS.find(gives) ?? null;
}

/** The floors that have to be behind someone who looks like this. */
export function getFloorsForLook({
  card,
  frame,
  season,
}: Partial<Pick<ProfileLook, "card" | "frame" | "season">>): ClimbFloor[] {
  const floors = [
    card && getFloorWith("paper", card.paper),
    card?.pattern && getFloorWith("pattern", card.pattern),
    frame && getFloorWith("frame", frame),
    season && getFloorWith("season", season),
  ];
  return CLIMB_FLOORS.filter((floor) => floors.includes(floor));
}
