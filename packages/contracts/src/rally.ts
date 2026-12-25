import { z } from "zod";

export const RALLY_NOUNS = ["cat", "dog", "fish", "oni"] as const;
export type RallyNoun = (typeof RALLY_NOUNS)[number];
export const rallyNounSchema = z.enum(RALLY_NOUNS);

export const RALLY_PUPPETS = [
  "catInBox",
  "catOnRoof",
  "bigDog",
  "smallDog",
  "redFish",
  "blueFish",
  "oni",
] as const;
export type RallyPuppet = (typeof RALLY_PUPPETS)[number];
export const rallyPuppetSchema = z.enum(RALLY_PUPPETS);

export const RALLY_TWINS = [
  "catInBox",
  "catOnRoof",
  "bigDog",
  "smallDog",
  "redFish",
  "blueFish",
] as const satisfies readonly RallyPuppet[];

export const RALLY_VERBS = [
  "eat",
  "chase",
  "push",
  "save",
  "wake",
  "bite",
  "call",
  "wash",
] as const;
export type RallyVerb = (typeof RALLY_VERBS)[number];
export const rallyVerbSchema = z.enum(RALLY_VERBS);

export const RALLY_ACTIONS = [...RALLY_VERBS, "order"] as const;
export type RallyAction = (typeof RALLY_ACTIONS)[number];

export const RALLY_SPECIALS = [
  "passive",
  "causative",
  "negative",
  "times",
  "companion",
  "before",
] as const;
export type RallySpecial = (typeof RALLY_SPECIALS)[number];
export const rallySpecialSchema = z.enum(RALLY_SPECIALS);

export const rallyPieceSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("modifier"), puppet: z.enum(RALLY_TWINS) }),
  z.object({ type: z.literal("passive") }),
  z.object({ type: z.literal("causative"), noun: rallyNounSchema }),
  z.object({ type: z.literal("negative") }),
  z.object({
    type: z.literal("times"),
    count: z.union([z.literal(2), z.literal(3)]),
  }),
  z.object({ type: z.literal("companion"), noun: rallyNounSchema }),
  z.object({
    type: z.literal("before"),
    noun: rallyNounSchema,
    verb: rallyVerbSchema,
  }),
]);
export type RallyPiece = z.infer<typeof rallyPieceSchema>;

export const RALLY_CHUNKS = [
  "ga",
  "ni",
  "wo",
  "times",
  "companion",
  "before",
] as const;
export type RallyChunkId = (typeof RALLY_CHUNKS)[number];

export const MAX_RALLY_PIECES = 6;

export const rallyOrderSchema = z
  .array(z.enum(RALLY_CHUNKS))
  .min(2)
  .max(RALLY_CHUNKS.length);

export const rallySentenceSchema = z.object({
  verb: rallyVerbSchema,
  doer: rallyNounSchema,
  target: rallyNounSchema,
  pieces: z.array(rallyPieceSchema).max(MAX_RALLY_PIECES),
  order: rallyOrderSchema,
});
export type RallySentence = z.infer<typeof rallySentenceSchema>;

export const RALLY_STAMPS = [1, 2, 3, "not"] as const;
export const rallyStampSchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal("not"),
]);
export type RallyStamp = z.infer<typeof rallyStampSchema>;

export const MAX_RALLY_ARROWS = 6;

export const rallyArrowSchema = z.object({
  from: rallyPuppetSchema,
  to: rallyPuppetSchema,
  action: z.enum(RALLY_ACTIONS),
  stamp: rallyStampSchema,
});
export type RallyArrow = z.infer<typeof rallyArrowSchema>;
export const rallyArrowsSchema = z
  .array(rallyArrowSchema)
  .max(MAX_RALLY_ARROWS);

export const RALLY_MISTAKES = [
  "timeUp",
  "nothing",
  "who",
  "toWhom",
  "action",
  "count",
  "not",
  "missing",
  "extra",
  "order",
] as const;

const rallyStepSchema = z.object({
  from: rallyNounSchema,
  to: rallyNounSchema,
  action: z.enum(RALLY_ACTIONS),
  stamp: rallyStampSchema,
  phase: z.number().int().nonnegative(),
  fromMark: z.string().min(1),
  toMark: z.string().min(1),
});
export type RallyStep = z.infer<typeof rallyStepSchema>;

export const rallyMistakeSchema = z.object({
  kind: z.enum(RALLY_MISTAKES),
  isTwin: z.boolean(),
  step: rallyStepSchema.nullable(),
});
export type RallyMistake = z.infer<typeof rallyMistakeSchema>;

const playerIdSchema = z.number().int().positive();

export const rallyPointSchema = z.object({
  sentence: rallySentenceSchema,
  winnerId: playerIdSchema,
  loserId: playerIdSchema,
  arrows: rallyArrowsSchema,
  mistake: rallyMistakeSchema.nullable(),
  gained: rallySpecialSchema.nullable(),
});
export type RallyPoint = z.infer<typeof rallyPointSchema>;

export const rallyStateSchema = z.object({
  turn: z.number().int().nonnegative(),
  phase: z.enum(["attach", "act", "reveal"]),
  activeId: playerIdSchema,
  hits: z.number().int().nonnegative(),
  sentence: rallySentenceSchema,
  offers: z.array(rallyPieceSchema).nullable(),
  sides: z
    .array(
      z.object({
        playerId: playerIdSchema,
        goal: z.number().int().positive(),
        owned: z.array(rallySpecialSchema),
      }),
    )
    .length(2),
  readyIds: z.array(playerIdSchema),
  past: z.array(rallyPointSchema),
});
export type RallyState = z.infer<typeof rallyStateSchema>;

export const rallyActRequestSchema = z.object({
  turn: z.number().int().nonnegative(),
  arrows: rallyArrowsSchema,
  isTimeUp: z.boolean(),
});
export type RallyActRequest = z.infer<typeof rallyActRequestSchema>;

export const rallyHitRequestSchema = z.object({
  turn: z.number().int().nonnegative(),
  offer: z.number().int().nonnegative().nullable(),
  order: rallyOrderSchema,
});
export type RallyHitRequest = z.infer<typeof rallyHitRequestSchema>;

export const rallyNextRequestSchema = z.object({
  turn: z.number().int().nonnegative(),
});
export type RallyNextRequest = z.infer<typeof rallyNextRequestSchema>;

export type RallyLanguage = "vi" | "en";
export type RallyTextPart = {
  text: string;
  reading: string | null;
  kind: "modifier" | "noun" | "particle" | "verb" | "plain";
  isNew: boolean;
};
export type RallyChunk = {
  id: RallyChunkId | "verb";
  parts: RallyTextPart[];
};

type Ruby = [text: string, reading: string | null];

const NOUN_RUBY: Record<RallyNoun, Ruby> = {
  cat: ["猫", "ねこ"],
  dog: ["犬", "いぬ"],
  fish: ["魚", "さかな"],
  oni: ["鬼", "おに"],
};

type RallyTwin = (typeof RALLY_TWINS)[number];

const MODIFIER_RUBY: Record<RallyTwin, Ruby[]> = {
  catInBox: [
    ["箱", "はこ"],
    ["の", null],
    ["中", "なか"],
    ["の", null],
  ],
  catOnRoof: [
    ["屋根", "やね"],
    ["の", null],
    ["上", "うえ"],
    ["の", null],
  ],
  bigDog: [
    ["大", "おお"],
    ["きい", null],
  ],
  smallDog: [
    ["小", "ちい"],
    ["さい", null],
  ],
  redFish: [
    ["赤", "あか"],
    ["い", null],
  ],
  blueFish: [
    ["青", "あお"],
    ["い", null],
  ],
};

const PUPPET_NOUN: Record<RallyPuppet, RallyNoun> = {
  catInBox: "cat",
  catOnRoof: "cat",
  bigDog: "dog",
  smallDog: "dog",
  redFish: "fish",
  blueFish: "fish",
  oni: "oni",
};

type VerbForm = "plain" | "passive" | "causative" | "negative" | "te";

const VERB_FORMS: Record<
  RallyVerb,
  { kanji: string; reading: string } & Record<VerbForm, string>
> = {
  eat: {
    kanji: "食",
    reading: "た",
    plain: "べる",
    passive: "べられる",
    causative: "べさせる",
    negative: "べない",
    te: "べて",
  },
  chase: {
    kanji: "追",
    reading: "お",
    plain: "いかける",
    passive: "いかけられる",
    causative: "いかけさせる",
    negative: "いかけない",
    te: "いかけて",
  },
  push: {
    kanji: "押",
    reading: "お",
    plain: "す",
    passive: "される",
    causative: "させる",
    negative: "さない",
    te: "して",
  },
  save: {
    kanji: "助",
    reading: "たす",
    plain: "ける",
    passive: "けられる",
    causative: "けさせる",
    negative: "けない",
    te: "けて",
  },
  wake: {
    kanji: "起",
    reading: "お",
    plain: "こす",
    passive: "こされる",
    causative: "こさせる",
    negative: "こさない",
    te: "こして",
  },
  bite: {
    kanji: "噛",
    reading: "か",
    plain: "む",
    passive: "まれる",
    causative: "ませる",
    negative: "まない",
    te: "んで",
  },
  call: {
    kanji: "呼",
    reading: "よ",
    plain: "ぶ",
    passive: "ばれる",
    causative: "ばせる",
    negative: "ばない",
    te: "んで",
  },
  wash: {
    kanji: "洗",
    reading: "あら",
    plain: "う",
    passive: "われる",
    causative: "わせる",
    negative: "わない",
    te: "って",
  },
};

const COUNT_RUBY: Record<2 | 3, Ruby> = {
  2: ["二回", "にかい"],
  3: ["三回", "さんかい"],
};

export function getRallyNoun(puppet: RallyPuppet): RallyNoun {
  return PUPPET_NOUN[puppet];
}

export function getRallyPuppets(noun: RallyNoun): RallyPuppet[] {
  return RALLY_PUPPETS.filter((puppet) => PUPPET_NOUN[puppet] === noun);
}

export function isRallySpecial(
  piece: RallyPiece,
): piece is Exclude<RallyPiece, { type: "modifier" }> {
  return piece.type !== "modifier";
}

export function createRallySentence(
  verb: RallyVerb,
  doer: RallyNoun,
  target: RallyNoun,
): RallySentence {
  return { verb, doer, target, pieces: [], order: ["ga", "wo"] };
}

function findPiece<T extends RallyPiece["type"]>(
  { pieces }: RallySentence,
  type: T,
) {
  return pieces.find(
    (piece): piece is Extract<RallyPiece, { type: T }> => piece.type === type,
  );
}

function getNounOf(
  sentence: RallySentence,
  id: RallyChunkId,
): RallyNoun | null {
  const causative = findPiece(sentence, "causative");
  switch (id) {
    case "ga":
      return causative?.noun ?? sentence.doer;
    case "ni":
      if (causative) return sentence.doer;
      return findPiece(sentence, "passive") ? sentence.target : null;
    case "wo":
      return findPiece(sentence, "passive") ? null : sentence.target;
    case "companion":
      return findPiece(sentence, "companion")?.noun ?? null;
    case "before":
      return findPiece(sentence, "before")?.noun ?? null;
    case "times":
      return null;
  }
}

export function getRallyNouns(sentence: RallySentence): RallyNoun[] {
  return sentence.order
    .map((id) => getNounOf(sentence, id))
    .filter((noun) => noun !== null);
}

export function getRallyModifier(
  { pieces }: RallySentence,
  noun: RallyNoun,
): RallyPuppet | null {
  for (const piece of pieces) {
    if (piece.type === "modifier" && PUPPET_NOUN[piece.puppet] === noun) {
      return piece.puppet;
    }
  }
  return null;
}

export function fitsRally(sentence: RallySentence, piece: RallyPiece): boolean {
  if (sentence.pieces.length >= MAX_RALLY_PIECES) return false;
  const has = (type: RallyPiece["type"]) => !!findPiece(sentence, type);
  const nouns = getRallyNouns(sentence);

  if (piece.type === "modifier") {
    const noun = PUPPET_NOUN[piece.puppet];
    return nouns.includes(noun) && getRallyModifier(sentence, noun) === null;
  }
  if (has("negative") || has(piece.type)) return false;
  if ("noun" in piece && nouns.includes(piece.noun)) return false;
  switch (piece.type) {
    case "passive":
      return !has("causative");
    case "causative":
      return !has("passive") && !has("companion") && !has("before");
    case "negative":
      return !sentence.pieces.some(isRallySpecial);
    case "times":
      return true;
    case "companion":
      return !has("causative");
    case "before":
      return !has("causative") && piece.verb !== sentence.verb;
  }
}

export function listRallyPieces(sentence: RallySentence): RallyPiece[] {
  const all: RallyPiece[] = [
    ...RALLY_TWINS.map((puppet) => ({ type: "modifier" as const, puppet })),
    { type: "passive" },
    ...RALLY_NOUNS.map((noun) => ({ type: "causative" as const, noun })),
    { type: "negative" },
    { type: "times", count: 2 },
    { type: "times", count: 3 },
    ...RALLY_NOUNS.map((noun) => ({ type: "companion" as const, noun })),
    ...RALLY_NOUNS.flatMap((noun) =>
      RALLY_VERBS.map((verb) => ({ type: "before" as const, noun, verb })),
    ),
  ];
  return all.filter((piece) => fitsRally(sentence, piece));
}

function isClearOrder(order: RallyChunkId[]): boolean {
  const before = order.indexOf("before");
  if (order.slice(0, Math.max(0, before)).some((id) => id !== "ga")) {
    return false;
  }
  const companion = order.indexOf("companion");
  const previous = order
    .slice(0, Math.max(0, companion))
    .filter((id) => id !== "times")
    .at(-1);
  return previous !== "wo" && previous !== "ni";
}

export function isRallyOrder(
  sentence: RallySentence,
  order: RallyChunkId[],
): boolean {
  return (
    order.length === sentence.order.length &&
    new Set(order).size === order.length &&
    order.every((id) => sentence.order.includes(id)) &&
    isClearOrder(order)
  );
}

function permute<T>(items: T[]): T[][] {
  if (items.length === 0) return [[]];
  return items.flatMap((item, index) =>
    permute(items.filter((_, other) => other !== index)).map((rest) => [
      item,
      ...rest,
    ]),
  );
}

export function listRallyOrders({ order }: RallySentence): RallyChunkId[][] {
  return permute(order).filter(isClearOrder);
}

export function reorderRally(
  sentence: RallySentence,
  order: RallyChunkId[],
): RallySentence {
  if (!isRallyOrder(sentence, order)) {
    throw new Error("The chunks cannot stand in this order");
  }
  return { ...sentence, order };
}

function insertAt<T>(items: T[], index: number, item: T): T[] {
  return [...items.slice(0, index), item, ...items.slice(index)];
}

export function attachRally(
  sentence: RallySentence,
  piece: RallyPiece,
): RallySentence {
  if (!fitsRally(sentence, piece)) {
    throw new Error("This piece does not fit the sentence");
  }
  let { order } = sentence;
  const ga = order.indexOf("ga");
  switch (piece.type) {
    case "passive":
      order = order.map((id) => (id === "wo" ? "ni" : id));
      break;
    case "causative":
      order = ["ga", ...order.map((id) => (id === "ga" ? "ni" : id))];
      break;
    case "times":
      order = [...order, "times"];
      break;
    case "companion":
      order = insertAt(
        order,
        Math.max(ga, order.indexOf("before")) + 1,
        "companion",
      );
      break;
    case "before":
      order = insertAt(order, ga === 0 ? 1 : 0, "before");
      break;
  }
  return { ...sentence, pieces: [...sentence.pieces, piece], order };
}

function toParts(
  rubies: Ruby[],
  kind: RallyTextPart["kind"],
  isNew: boolean,
): RallyTextPart[] {
  return rubies.map(([text, reading]) => ({ text, reading, kind, isNew }));
}

function conjugate(verb: RallyVerb, form: VerbForm): Ruby[] {
  const { kanji, reading, [form]: ending } = VERB_FORMS[verb];
  return [
    [kanji, reading],
    [ending, null],
  ];
}

function getVerbForm(sentence: RallySentence): VerbForm {
  if (findPiece(sentence, "passive")) return "passive";
  if (findPiece(sentence, "causative")) return "causative";
  if (findPiece(sentence, "negative")) return "negative";
  return "plain";
}

const VERB_PIECES: RallyPiece["type"][] = ["passive", "causative", "negative"];

export function renderRally(sentence: RallySentence): RallyChunk[] {
  const newest = sentence.pieces.at(-1);

  const renderNoun = (noun: RallyNoun, isNew: boolean): RallyTextPart[] => {
    const puppet = getRallyModifier(sentence, noun);
    const isNewModifier =
      newest?.type === "modifier" && newest.puppet === puppet;
    return [
      ...(puppet && puppet !== "oni"
        ? toParts(MODIFIER_RUBY[puppet], "modifier", isNewModifier || isNew)
        : []),
      ...toParts([NOUN_RUBY[noun]], "noun", isNew),
    ];
  };

  const chunks = sentence.order.map((id): RallyChunk => {
    if (id === "times") {
      const { count } = findPiece(sentence, "times")!;
      return {
        id,
        parts: toParts([COUNT_RUBY[count]], "plain", newest?.type === "times"),
      };
    }
    const noun = getNounOf(sentence, id)!;
    if (id === "companion") {
      const isNew = newest?.type === "companion";
      return {
        id,
        parts: [
          ...renderNoun(noun, isNew),
          ...toParts([["と", null]], "particle", isNew),
          ...toParts(
            [
              ["一緒", "いっしょ"],
              ["に", null],
            ],
            "plain",
            isNew,
          ),
        ],
      };
    }
    if (id === "before") {
      const isNew = newest?.type === "before";
      return {
        id,
        parts: [
          ...renderNoun(noun, isNew),
          ...toParts([["を", null]], "particle", isNew),
          ...toParts(
            conjugate(findPiece(sentence, "before")!.verb, "te"),
            "verb",
            isNew,
          ),
          ...toParts([["から", null]], "plain", isNew),
        ],
      };
    }
    const isNewDoer = id === "ga" && newest?.type === "causative";
    const isNewParticle =
      isNewDoer ||
      (id === "ni" &&
        (newest?.type === "passive" || newest?.type === "causative"));
    const particle = { ga: "が", ni: "に", wo: "を" }[id];
    return {
      id,
      parts: [
        ...renderNoun(noun, isNewDoer),
        ...toParts([[particle, null]], "particle", isNewParticle),
      ],
    };
  });

  return [
    ...chunks,
    {
      id: "verb",
      parts: toParts(
        conjugate(sentence.verb, getVerbForm(sentence)),
        "verb",
        !!newest && VERB_PIECES.includes(newest.type),
      ),
    },
  ];
}

export function getRallyText(sentence: RallySentence): string {
  return renderRally(sentence)
    .flatMap(({ parts }) => parts.map(({ text }) => text))
    .join("");
}

export function getRallyReading(sentence: RallySentence): string {
  return renderRally(sentence)
    .map(({ parts }) =>
      parts.map(({ text, reading }) => reading ?? text).join(""),
    )
    .join(" ");
}

export function renderRallyPiece(
  sentence: RallySentence,
  piece: RallyPiece,
): RallyTextPart[][] {
  return renderRally(attachRally(sentence, piece))
    .map(({ parts }) => parts.filter(({ isNew }) => isNew))
    .filter((parts) => parts.length > 0);
}

export function getRallySteps(sentence: RallySentence): RallyStep[] {
  const main = {
    action: sentence.verb,
    stamp: (findPiece(sentence, "negative")
      ? "not"
      : (findPiece(sentence, "times")?.count ?? 1)) as RallyStamp,
    phase: 1,
  };
  const ga = getNounOf(sentence, "ga")!;
  const { doer, target } = sentence;
  const companion = findPiece(sentence, "companion")?.noun;
  const before = findPiece(sentence, "before");
  const steps: RallyStep[] = [];

  if (before) {
    steps.push({
      from: ga,
      to: before.noun,
      action: before.verb,
      stamp: 1,
      phase: 0,
      fromMark: "が",
      toMark: "を",
    });
  }
  if (findPiece(sentence, "causative")) {
    steps.push(
      {
        from: ga,
        to: doer,
        action: "order",
        stamp: 1,
        phase: 1,
        fromMark: "が",
        toMark: "に",
      },
      { from: doer, to: target, ...main, fromMark: "に", toMark: "を" },
    );
  } else if (findPiece(sentence, "passive")) {
    steps.push({ from: target, to: ga, ...main, fromMark: "に", toMark: "が" });
    if (companion) {
      steps.push({
        from: target,
        to: companion,
        ...main,
        fromMark: "に",
        toMark: "と",
      });
    }
  } else {
    steps.push({ from: ga, to: target, ...main, fromMark: "が", toMark: "を" });
    if (companion) {
      steps.push({
        from: companion,
        to: target,
        ...main,
        fromMark: "と",
        toMark: "を",
      });
    }
  }
  return steps;
}

export function castRally(
  sentence: RallySentence,
  noun: RallyNoun,
): RallyPuppet {
  return getRallyModifier(sentence, noun) ?? getRallyPuppets(noun)[0];
}

export function getRallyArrows(sentence: RallySentence): RallyArrow[] {
  return getRallySteps(sentence).map(({ from, to, action, stamp }) => ({
    from: castRally(sentence, from),
    to: castRally(sentence, to),
    action,
    stamp,
  }));
}

type Issue = Pick<RallyMistake, "kind" | "isTwin"> & { cost: number };

export function judgeRally(
  sentence: RallySentence,
  arrows: RallyArrow[],
): RallyMistake | null {
  if (arrows.length === 0) {
    return { kind: "nothing", isTwin: false, step: null };
  }
  const steps = getRallySteps(sentence);
  const count = findPiece(sentence, "times")?.count ?? 1;

  function checkPuppet(
    cast: Map<RallyNoun, RallyPuppet>,
    noun: RallyNoun,
    puppet: RallyPuppet,
    kind: "who" | "toWhom",
  ): Issue | null {
    if (PUPPET_NOUN[puppet] !== noun) return { kind, isTwin: false, cost: 2 };
    const expected = getRallyModifier(sentence, noun) ?? cast.get(noun);
    if (expected && expected !== puppet) return { kind, isTwin: true, cost: 1 };
    cast.set(noun, puppet);
    return null;
  }

  function check(
    cast: Map<RallyNoun, RallyPuppet>,
    step: RallyStep,
    arrow: RallyArrow,
  ): Issue[] {
    const issues = [
      checkPuppet(cast, step.from, arrow.from, "who"),
      checkPuppet(cast, step.to, arrow.to, "toWhom"),
    ].filter((issue) => issue !== null);
    if (arrow.action !== step.action) {
      issues.push({ kind: "action", isTwin: false, cost: 2 });
    }
    const isStampRight =
      arrow.stamp === step.stamp ||
      (step.action === "order" && arrow.stamp === count);
    if (!isStampRight) {
      const isAboutNot = arrow.stamp === "not" || step.stamp === "not";
      issues.push({
        kind: isAboutNot ? "not" : "count",
        isTwin: false,
        cost: 1,
      });
    }
    return issues;
  }

  type Match = {
    cost: number;
    used: number[];
    first: { issue: Issue; step: RallyStep } | null;
    missing: RallyStep | null;
  };
  let best: Match = { cost: Infinity, used: [], first: null, missing: null };

  function visit(
    index: number,
    cast: Map<RallyNoun, RallyPuppet>,
    match: Match,
  ) {
    if (match.cost >= best.cost) return;
    if (index === steps.length) {
      best = match;
      return;
    }
    const step = steps[index];
    arrows.forEach((arrow, position) => {
      if (match.used.includes(position)) return;
      const nextCast = new Map(cast);
      const issues = check(nextCast, step, arrow);
      const issue = issues.at(0);
      visit(index + 1, nextCast, {
        cost: match.cost + issues.reduce((sum, { cost }) => sum + cost, 0),
        used: [...match.used, position],
        first: match.first ?? (issue ? { issue, step } : null),
        missing: match.missing,
      });
    });
    visit(index + 1, cast, {
      ...match,
      cost: match.cost + 10,
      used: [...match.used, -1],
      missing: match.missing ?? step,
    });
  }
  visit(0, new Map(), { cost: 0, used: [], first: null, missing: null });

  const { first, missing, used } = best;
  if (first) {
    const { kind, isTwin } = first.issue;
    return { kind, isTwin, step: first.step };
  }
  if (missing) return { kind: "missing", isTwin: false, step: missing };
  if (arrows.length > steps.length) {
    return { kind: "extra", isTwin: false, step: null };
  }
  const isInOrder = steps.every(({ phase }, index) =>
    steps.every(
      (later, other) => later.phase <= phase || used[other] > used[index],
    ),
  );
  return isInOrder ? null : { kind: "order", isTwin: false, step: steps[0] };
}

export function getRallyActions(
  sentence: RallySentence,
  hasOrder: boolean,
): RallyAction[] {
  const needed = [
    ...new Set(getRallySteps(sentence).map(({ action }) => action)),
  ].filter((action) => action !== "order");
  const seed = Array.from(getRallyText(sentence)).reduce(
    (sum, char) => (sum * 31 + char.charCodeAt(0)) % 9973,
    7,
  );
  const start = seed % RALLY_VERBS.length;
  const wrong = [
    ...RALLY_VERBS.slice(start),
    ...RALLY_VERBS.slice(0, start),
  ].filter((verb) => !needed.includes(verb));
  const verbs = RALLY_VERBS.filter((verb) =>
    [...needed, ...wrong].slice(0, 3).includes(verb),
  );
  return hasOrder || findPiece(sentence, "causative")
    ? [...verbs, "order"]
    : verbs;
}

const NAMES: Record<RallyLanguage, Record<RallyPuppet | RallyNoun, string>> = {
  vi: {
    cat: "mèo",
    catInBox: "mèo trong hộp",
    catOnRoof: "mèo trên mái nhà",
    dog: "chó",
    bigDog: "chó to",
    smallDog: "chó nhỏ",
    fish: "cá",
    redFish: "cá đỏ",
    blueFish: "cá xanh",
    oni: "quỷ",
  },
  en: {
    cat: "a cat",
    catInBox: "the cat in the box",
    catOnRoof: "the cat on the roof",
    dog: "a dog",
    bigDog: "the big dog",
    smallDog: "the small dog",
    fish: "a fish",
    redFish: "the red fish",
    blueFish: "the blue fish",
    oni: "the ogre",
  },
};

const VI_VERBS: Record<RallyAction, string> = {
  eat: "ăn",
  chase: "đuổi",
  push: "đẩy",
  save: "cứu",
  wake: "đánh thức",
  bite: "cắn",
  call: "gọi",
  wash: "tắm cho",
  order: "ra lệnh cho",
};
const VI_GOOD_VERBS: RallyVerb[] = ["save", "call", "wash"];

const EN_VERBS: Record<
  RallyVerb,
  { base: string; does: string; done: string }
> = {
  eat: { base: "eat", does: "eats", done: "eaten" },
  chase: { base: "chase", does: "chases", done: "chased" },
  push: { base: "push", does: "pushes", done: "pushed" },
  save: { base: "save", does: "saves", done: "saved" },
  wake: { base: "wake up", does: "wakes up", done: "woken up" },
  bite: { base: "bite", does: "bites", done: "bitten" },
  call: { base: "call", does: "calls", done: "called" },
  wash: { base: "wash", does: "washes", done: "washed" },
};

export function getRallyName(
  id: RallyPuppet | RallyNoun,
  language: RallyLanguage,
): string {
  return NAMES[language][id];
}

export function translateRally(
  sentence: RallySentence,
  language: RallyLanguage,
): string {
  const { verb, doer, target } = sentence;
  const name = (noun: RallyNoun) =>
    NAMES[language][getRallyModifier(sentence, noun) ?? noun];
  const ga = name(getNounOf(sentence, "ga")!);
  const form = getVerbForm(sentence);
  const count = findPiece(sentence, "times")?.count;
  const companion = findPiece(sentence, "companion");
  const before = findPiece(sentence, "before");

  let text: string;
  if (language === "vi") {
    const main = {
      plain: `${VI_VERBS[verb]} ${name(target)}`,
      te: "",
      negative: `không ${VI_VERBS[verb]} ${name(target)}`,
      passive: `${VI_GOOD_VERBS.includes(verb) ? "được" : "bị"} ${name(target)} ${VI_VERBS[verb]}`,
      causative: `bắt ${name(doer)} ${VI_VERBS[verb]} ${name(target)}`,
    }[form];
    text = [
      ga,
      before && `${VI_VERBS[before.verb]} ${name(before.noun)}, sau đó`,
      companion && `cùng ${name(companion.noun)}`,
      main,
      count && { 2: "hai lần", 3: "ba lần" }[count],
    ]
      .filter(Boolean)
      .join(" ");
  } else {
    const { base, does, done } = EN_VERBS[verb];
    const main = {
      plain: `${does} ${name(target)}`,
      te: "",
      negative: `does not ${base} ${name(target)}`,
      passive: `is ${done} by ${name(target)}`,
      causative: `makes ${name(doer)} ${base} ${name(target)}`,
    }[form];
    const together = companion && `together with ${name(companion.noun)}`;
    text = [
      ga,
      before &&
        `${EN_VERBS[before.verb].does} ${name(before.noun)}, and then${together ? "," : ""}`,
      together && (before ? `${together},` : `, ${together},`),
      main,
      count && { 2: "twice", 3: "three times" }[count],
    ]
      .filter(Boolean)
      .join(" ")
      .replace(" , ", ", ");
  }
  return `${text[0].toUpperCase()}${text.slice(1)}.`;
}
