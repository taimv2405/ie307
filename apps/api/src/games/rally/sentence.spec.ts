import {
  attachRally,
  castRally,
  createRallySentence,
  fitsRally,
  getRallyActions,
  getRallyArrows,
  getRallyNoun,
  getRallyNouns,
  getRallyPuppets,
  getRallySteps,
  getRallyText,
  isRallyOrder,
  judgeRally,
  listRallyOrders,
  listRallyPieces,
  MAX_RALLY_PIECES,
  RALLY_NOUNS,
  RALLY_VERBS,
  type RallyArrow,
  type RallyChunkId,
  type RallyPiece,
  type RallySentence,
  type RallyVerb,
  rallySentenceSchema,
  renderRally,
  renderRallyPiece,
  reorderRally,
  translateRally,
} from "@ie307/contracts";
import { describe, expect, it } from "vitest";

function build(
  [doer, target, verb]: [
    RallySentence["doer"],
    RallySentence["target"],
    RallyVerb,
  ],
  pieces: RallyPiece[] = [],
  order?: RallyChunkId[],
) {
  const sentence = pieces.reduce(
    attachRally,
    createRallySentence(verb, doer, target),
  );
  return order ? reorderRally(sentence, order) : sentence;
}

function arrow(
  from: RallyArrow["from"],
  to: RallyArrow["to"],
  action: RallyArrow["action"],
  stamp: RallyArrow["stamp"] = 1,
): RallyArrow {
  return { from, to, action, stamp };
}

function spaced(sentence: RallySentence) {
  return renderRally(sentence)
    .map(({ parts }) => parts.map(({ text }) => text).join(""))
    .join(" ");
}

const modifier = (
  puppet: Extract<RallyPiece, { type: "modifier" }>["puppet"],
): RallyPiece => ({ type: "modifier", puppet });

const TWINS: RallySentence = build(["cat", "fish", "eat"]);

describe("the sentences of the spec", () => {
  it("猫が 魚を 食べる takes any cat and any fish", () => {
    expect(spaced(TWINS)).toBe("猫が 魚を 食べる");
    for (const cat of getRallyPuppets("cat")) {
      for (const fish of getRallyPuppets("fish")) {
        expect(judgeRally(TWINS, [arrow(cat, fish, "eat")])).toBeNull();
      }
    }
  });

  it("赤い魚を 箱の中の猫が 食べる means that the cat eats", () => {
    const sentence = build(
      ["cat", "fish", "eat"],
      [modifier("redFish"), modifier("catInBox")],
      ["wo", "ga"],
    );
    expect(spaced(sentence)).toBe("赤い魚を 箱の中の猫が 食べる");
    expect(
      judgeRally(sentence, [arrow("catInBox", "redFish", "eat")]),
    ).toBeNull();
    expect(
      judgeRally(sentence, [arrow("redFish", "catInBox", "eat")]),
    ).toMatchObject({ kind: "who" });
  });

  it("赤い魚に 箱の中の猫が 食べられる means that the fish eats", () => {
    const sentence = build(
      ["cat", "fish", "eat"],
      [modifier("redFish"), modifier("catInBox"), { type: "passive" }],
      ["ni", "ga"],
    );
    expect(spaced(sentence)).toBe("赤い魚に 箱の中の猫が 食べられる");
    expect(
      judgeRally(sentence, [arrow("redFish", "catInBox", "eat")]),
    ).toBeNull();
    expect(translateRally(sentence, "vi")).toBe("Mèo trong hộp bị cá đỏ ăn.");
  });

  it("鬼が 大きい犬に 魚を 追いかけさせる is an order and a chase", () => {
    const sentence = build(
      ["dog", "fish", "chase"],
      [modifier("bigDog"), { type: "causative", noun: "oni" }],
    );
    expect(spaced(sentence)).toBe("鬼が 大きい犬に 魚を 追いかけさせる");
    const order = arrow("oni", "bigDog", "order");
    const chase = arrow("bigDog", "blueFish", "chase");
    expect(judgeRally(sentence, [order, chase])).toBeNull();
    expect(judgeRally(sentence, [chase, order])).toBeNull();
    expect(judgeRally(sentence, [chase])).toMatchObject({ kind: "missing" });
    expect(translateRally(sentence, "vi")).toBe("Quỷ bắt chó to đuổi cá.");
  });

  it("猫が 犬と一緒に 魚を 押す needs the same fish twice", () => {
    const sentence = build(
      ["cat", "fish", "push"],
      [{ type: "companion", noun: "dog" }],
    );
    expect(spaced(sentence)).toBe("猫が 犬と一緒に 魚を 押す");
    const cat = arrow("catInBox", "redFish", "push");
    expect(
      judgeRally(sentence, [cat, arrow("smallDog", "redFish", "push")]),
    ).toBeNull();
    expect(
      judgeRally(sentence, [cat, arrow("smallDog", "blueFish", "push")]),
    ).toMatchObject({ kind: "toWhom", isTwin: true });
  });

  it("猫が 小さい犬を 押してから 魚に 食べられる keeps the order and the cat", () => {
    const sentence = build(
      ["cat", "fish", "eat"],
      [
        { type: "passive" },
        { type: "before", noun: "dog", verb: "push" },
        modifier("smallDog"),
      ],
    );
    expect(spaced(sentence)).toBe("猫が 小さい犬を押してから 魚に 食べられる");
    const push = arrow("catInBox", "smallDog", "push");
    const eat = arrow("redFish", "catInBox", "eat");
    expect(judgeRally(sentence, [push, eat])).toBeNull();
    expect(judgeRally(sentence, [eat, push])).toMatchObject({ kind: "order" });
    expect(
      judgeRally(sentence, [push, arrow("redFish", "catOnRoof", "eat")]),
    ).toMatchObject({ kind: "toWhom", isTwin: true });
    expect(translateRally(sentence, "vi")).toBe(
      "Mèo đẩy chó nhỏ, sau đó bị cá ăn.",
    );
  });

  it("犬が 猫を 起こさない needs the stamp", () => {
    const sentence = build(["dog", "cat", "wake"], [{ type: "negative" }]);
    expect(spaced(sentence)).toBe("犬が 猫を 起こさない");
    expect(
      judgeRally(sentence, [arrow("bigDog", "catInBox", "wake", "not")]),
    ).toBeNull();
    expect(
      judgeRally(sentence, [arrow("bigDog", "catInBox", "wake")]),
    ).toMatchObject({ kind: "not" });
  });
});

describe("the verbs", () => {
  const FORMS: Record<RallyVerb, string[]> = {
    eat: ["食べる", "食べられる", "食べさせる", "食べない", "食べて"],
    chase: [
      "追いかける",
      "追いかけられる",
      "追いかけさせる",
      "追いかけない",
      "追いかけて",
    ],
    push: ["押す", "押される", "押させる", "押さない", "押して"],
    save: ["助ける", "助けられる", "助けさせる", "助けない", "助けて"],
    wake: ["起こす", "起こされる", "起こさせる", "起こさない", "起こして"],
    bite: ["噛む", "噛まれる", "噛ませる", "噛まない", "噛んで"],
    call: ["呼ぶ", "呼ばれる", "呼ばせる", "呼ばない", "呼んで"],
    wash: ["洗う", "洗われる", "洗わせる", "洗わない", "洗って"],
  };
  const READINGS: Record<RallyVerb, string> = {
    eat: "たべる",
    chase: "おいかける",
    push: "おす",
    save: "たすける",
    wake: "おこす",
    bite: "かむ",
    call: "よぶ",
    wash: "あらう",
  };

  it.each(RALLY_VERBS)("%s has every form of the spec", (verb) => {
    const plain = createRallySentence(verb, "cat", "dog");
    const last = (sentence: RallySentence) =>
      spaced(sentence).split(" ").at(-1);
    const [dictionary, passive, causative, negative, te] = FORMS[verb];
    expect(last(plain)).toBe(dictionary);
    expect(last(attachRally(plain, { type: "passive" }))).toBe(passive);
    expect(last(attachRally(plain, { type: "causative", noun: "oni" }))).toBe(
      causative,
    );
    expect(last(attachRally(plain, { type: "negative" }))).toBe(negative);
    const other = verb === "eat" ? "push" : "eat";
    expect(
      spaced(
        attachRally(createRallySentence(other, "cat", "dog"), {
          type: "before",
          noun: "fish",
          verb,
        }),
      ),
    ).toContain(`魚を${te}から`);
    expect(
      renderRally(plain)
        .at(-1)!
        .parts.map(({ text, reading }) => reading ?? text)
        .join(""),
    ).toBe(READINGS[verb]);
  });
});

describe("the pieces", () => {
  it("exclude each other as the spec says", () => {
    const types = (sentence: RallySentence) => [
      ...new Set(listRallyPieces(sentence).map(({ type }) => type)),
    ];
    expect(types(TWINS)).toEqual([
      "modifier",
      "passive",
      "causative",
      "negative",
      "times",
      "companion",
      "before",
    ]);
    expect(types(attachRally(TWINS, { type: "negative" }))).toEqual([
      "modifier",
    ]);
    expect(types(attachRally(TWINS, { type: "passive" }))).toEqual([
      "modifier",
      "times",
      "companion",
      "before",
    ]);
    expect(
      types(attachRally(TWINS, { type: "causative", noun: "oni" })),
    ).toEqual(["modifier", "times"]);
    expect(types(attachRally(TWINS, { type: "times", count: 2 }))).toEqual([
      "modifier",
      "passive",
      "causative",
      "companion",
      "before",
    ]);
    expect(types(attachRally(TWINS, modifier("redFish")))).toContain(
      "negative",
    );
  });

  it("refuse a second modifier, a used noun, the same verb and a seventh piece", () => {
    const red = attachRally(TWINS, modifier("redFish"));
    expect(fitsRally(red, modifier("blueFish"))).toBe(false);
    expect(fitsRally(red, modifier("bigDog"))).toBe(false);
    expect(fitsRally(red, { type: "causative", noun: "fish" })).toBe(false);
    expect(fitsRally(red, { type: "before", noun: "dog", verb: "eat" })).toBe(
      false,
    );
    const full = build(
      ["cat", "fish", "eat"],
      [
        { type: "passive" },
        { type: "times", count: 3 },
        { type: "companion", noun: "dog" },
        { type: "before", noun: "oni", verb: "wash" },
        modifier("catOnRoof"),
        modifier("redFish"),
      ],
    );
    expect(spaced(full)).toBe(
      "屋根の上の猫が 鬼を洗ってから 犬と一緒に 赤い魚に 三回 食べられる",
    );
    expect(listRallyPieces(full)).toEqual([]);
    expect(() => attachRally(full, modifier("bigDog"))).toThrow();
  });

  it("show only what they add", () => {
    const show = (piece: RallyPiece) =>
      renderRallyPiece(TWINS, piece)
        .map((parts) => parts.map(({ text }) => text).join(""))
        .join(" ");
    expect(show({ type: "passive" })).toBe("に 食べられる");
    expect(show({ type: "causative", noun: "oni" })).toBe("鬼が に 食べさせる");
    expect(show(modifier("catInBox"))).toBe("箱の中の");
    expect(show({ type: "companion", noun: "dog" })).toBe("犬と一緒に");
    expect(show({ type: "before", noun: "dog", verb: "push" })).toBe(
      "犬を押してから",
    );
  });
});

describe("the order of the chunks", () => {
  it("cannot lose, double or invent a chunk", () => {
    expect(isRallyOrder(TWINS, ["wo", "ga"])).toBe(true);
    expect(isRallyOrder(TWINS, ["ga"])).toBe(false);
    expect(isRallyOrder(TWINS, ["ga", "ga"])).toBe(false);
    expect(isRallyOrder(TWINS, ["ga", "wo", "wo"])).toBe(false);
    expect(isRallyOrder(TWINS, ["ga", "ni"])).toBe(false);
  });

  it("never moves a count or a companion to another verb or noun", () => {
    const counted = build(
      ["cat", "fish", "eat"],
      [
        { type: "times", count: 2 },
        { type: "before", noun: "dog", verb: "push" },
      ],
    );
    expect(isRallyOrder(counted, ["times", "before", "ga", "wo"])).toBe(false);
    expect(isRallyOrder(counted, ["ga", "before", "wo", "times"])).toBe(true);
    const together = build(
      ["cat", "fish", "eat"],
      [{ type: "companion", noun: "dog" }],
    );
    expect(
      listRallyOrders(together).map((order) =>
        spaced(reorderRally(together, order)),
      ),
    ).toEqual([
      "猫が 犬と一緒に 魚を 食べる",
      "犬と一緒に 猫が 魚を 食べる",
      "犬と一緒に 魚を 猫が 食べる",
      "魚を 猫が 犬と一緒に 食べる",
    ]);
  });
});

describe("the judge", () => {
  const passive = build(
    ["cat", "fish", "eat"],
    [{ type: "passive" }, modifier("redFish"), { type: "times", count: 2 }],
  );
  const right = arrow("redFish", "catInBox", "eat", 2);

  it.each<[string, RallyArrow[], object | null]>([
    ["the right answer", [right], null],
    ["no arrows", [], { kind: "nothing", step: null }],
    [
      "word order",
      [arrow("catInBox", "redFish", "eat", 2)],
      { kind: "who", isTwin: false, step: { from: "fish", fromMark: "に" } },
    ],
    [
      "the wrong twin",
      [arrow("blueFish", "catInBox", "eat", 2)],
      { kind: "who", isTwin: true },
    ],
    [
      "the wrong target",
      [arrow("redFish", "oni", "eat", 2)],
      { kind: "toWhom", isTwin: false },
    ],
    [
      "the wrong action",
      [arrow("redFish", "catInBox", "bite", 2)],
      { kind: "action" },
    ],
    [
      "a forgotten count",
      [arrow("redFish", "catInBox", "eat")],
      { kind: "count" },
    ],
    [
      "a stamp that says no",
      [arrow("redFish", "catInBox", "eat", "not")],
      { kind: "not" },
    ],
    [
      "one arrow too many",
      [right, arrow("oni", "bigDog", "eat")],
      { kind: "extra" },
    ],
    ["the same arrow twice", [right, right], { kind: "extra" }],
  ])("names %s", (_, arrows, expected) => {
    const mistake = judgeRally(passive, arrows);
    if (expected) expect(mistake).toMatchObject(expected);
    else expect(mistake).toBeNull();
  });

  it("does not mind how often an order is stamped, as Japanese leaves it open", () => {
    const sentence = build(
      ["dog", "fish", "push"],
      [
        { type: "causative", noun: "oni" },
        { type: "times", count: 3 },
      ],
    );
    const push = arrow("bigDog", "redFish", "push", 3);
    const judge = (stamp: RallyArrow["stamp"]) =>
      judgeRally(sentence, [arrow("oni", "bigDog", "order", stamp), push]);
    expect(judge(1)).toBeNull();
    expect(judge(3)).toBeNull();
    expect(judge(2)).toMatchObject({ kind: "count" });
  });
});

const CHUNK =
  /^(?:(?:箱の中の|屋根の上の)?猫|(?:大きい|小さい)?犬|(?:赤い|青い)?魚|鬼)(?:が|に|を|と一緒に|を(?:食べて|追いかけて|押して|助けて|起こして|噛んで|呼んで|洗って)から)$/;

function checkGrammar(sentence: RallySentence) {
  const chunks = spaced(sentence).split(" ");
  const verb = chunks.at(-1)!;
  const nouns = chunks
    .slice(0, -1)
    .filter((chunk) => !/^[二三]回$/.test(chunk));
  for (const chunk of nouns) {
    if (!CHUNK.test(chunk)) return `chunk ${chunk}`;
  }
  const marks = nouns
    .map((chunk) => /(と一緒に|から|が|に|を)$/.exec(chunk)![1])
    .sort()
    .join("");
  const isPassive = /[らまさわば]れる$/.test(verb);
  const isCausative = !isPassive && /[させらまさわば]せる$/.test(verb);
  const main = marks.replace("から", "").replace("と一緒に", "");
  const expected = isPassive ? "がに" : isCausative ? "がにを" : "がを";
  if (main !== Array.from(expected).sort().join("")) {
    return `${marks} with ${verb}`;
  }
  const kanji = nouns.map((chunk) => /[猫犬魚鬼]/.exec(chunk)![0]);
  if (new Set(kanji).size !== kanji.length) return "a noun twice";
  return null;
}

function toMeaning(sentence: RallySentence) {
  return JSON.stringify([
    getRallySteps(sentence).map(({ from, to, action, stamp, phase }) => [
      from,
      to,
      action,
      stamp,
      phase,
    ]),
    getRallyNouns(sentence)
      .map((noun) =>
        castRally(sentence, noun) &&
        sentence.pieces.some(
          (piece) =>
            piece.type === "modifier" && getRallyNoun(piece.puppet) === noun,
        )
          ? castRally(sentence, noun)
          : noun,
      )
      .sort(),
  ]);
}

function toKey(sentence: RallySentence) {
  const parts = sentence.pieces.map((piece) => JSON.stringify(piece)).sort();
  return [sentence.doer, sentence.target, sentence.verb, ...parts].join("|");
}

function walk(verbs: RallyVerb[], beforeVerbs: RallyVerb[]) {
  const seen = new Map<string, RallySentence>();
  const queue = verbs.flatMap((verb) =>
    RALLY_NOUNS.flatMap((doer) =>
      RALLY_NOUNS.filter((target) => target !== doer).map((target) =>
        createRallySentence(verb, doer, target),
      ),
    ),
  );
  for (const sentence of queue) seen.set(toKey(sentence), sentence);
  while (queue.length > 0) {
    const sentence = queue.pop()!;
    for (const piece of listRallyPieces(sentence)) {
      if (piece.type === "before" && !beforeVerbs.includes(piece.verb)) {
        continue;
      }
      const next = attachRally(sentence, piece);
      const key = toKey(next);
      if (!seen.has(key)) {
        seen.set(key, next);
        queue.push(next);
      }
    }
  }
  return [...seen.values()];
}

function checkAll(sentences: RallySentence[], withOrders: boolean) {
  const meanings = new Map<string, string>();
  const translations = new Map<string, string>();
  const problems: string[] = [];
  let count = 0;
  for (const base of sentences) {
    const meaning = toMeaning(base);
    const arrows = getRallyArrows(base);
    const report = (problem: string) =>
      problems.push(`${spaced(base)}: ${problem}`);

    for (const language of ["vi", "en"] as const) {
      const text = `${language}:${translateRally(base, language)}`;
      if ((translations.get(text) ?? meaning) !== meaning) {
        report(`shares its translation: ${text}`);
      }
      if (/undefined|null|\s{2}/.test(text)) report(text);
      translations.set(text, meaning);
    }
    if (arrows.length < 1 || arrows.length > 3) report("arrows");
    const actions = getRallyActions(base, false);
    if (!arrows.every(({ action }) => actions.includes(action))) {
      report("an action is not offered");
    }
    if (base.pieces.length > MAX_RALLY_PIECES) report("too long");

    const orders = withOrders ? listRallyOrders(base) : [base.order];
    if (!orders.some((order) => order.join() === base.order.join())) {
      report("starts in an order that is not allowed");
    }
    for (const order of orders) {
      count += 1;
      const sentence = { ...base, order };
      const text = getRallyText(sentence);
      if ((meanings.get(text) ?? meaning) !== meaning) {
        report(`${text} has two meanings`);
      }
      meanings.set(text, meaning);
      const problem = checkGrammar(sentence);
      if (problem) report(`${text}: ${problem}`);
      if (toMeaning(sentence) !== meaning) report("the order changed it");
      if (judgeRally(sentence, arrows)) report(`${text} cannot be acted out`);
      if (/回.*から/.test(text)) report(`${text}: count before another verb`);
      if (
        /[をに](?:[二三]回)?[^がをに]*と一緒に/.test(text.replace("から", "が"))
      ) {
        report(`${text}: with whom?`);
      }
    }
  }
  return { problems: problems.slice(0, 10), count };
}

describe("every sentence that can be reached", () => {
  it("has one meaning with every verb", () => {
    const sentences = walk([...RALLY_VERBS], ["bite"]);
    const { problems, count } = checkAll(sentences, false);
    expect(problems).toEqual([]);
    expect(count).toBeGreaterThan(20_000);
  }, 120_000);

  it("keeps it in every order", () => {
    const sentences = walk(["wash"], ["push"]);
    const { problems, count } = checkAll(sentences, true);
    expect(problems).toEqual([]);
    expect(count).toBeGreaterThan(20_000);
    expect(rallySentenceSchema.safeParse(sentences.at(-1)).success).toBe(true);
  }, 120_000);

  it("rejects every other single arrow", () => {
    const puppets = RALLY_NOUNS.flatMap(getRallyPuppets);
    for (const sentence of walk(["eat"], [])) {
      const steps = getRallySteps(sentence);
      if (steps.length !== 1) continue;
      const accepted = puppets.flatMap((from) =>
        puppets
          .filter((to) => to !== from)
          .flatMap((to) =>
            ([1, 2, 3, "not"] as const).filter(
              (stamp) =>
                judgeRally(sentence, [arrow(from, to, "eat", stamp)]) === null,
            ),
          ),
      );
      const free = getRallyNouns(sentence).filter(
        (noun) =>
          noun !== "oni" &&
          !sentence.pieces.some(
            (piece) =>
              piece.type === "modifier" && getRallyNoun(piece.puppet) === noun,
          ),
      );
      expect(accepted).toHaveLength(2 ** free.length);
      expect(new Set(accepted)).toEqual(new Set([steps[0].stamp]));
    }
  });
});
