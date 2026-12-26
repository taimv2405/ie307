import { beforeAll, describe, expect, it } from "vitest";
import { readText } from "./read-text.js";
import { type WordIndex, WordIndexFile } from "./word-index.js";

let index: WordIndex;

beforeAll(async () => {
  index = await new WordIndexFile().load();
}, 60_000);

/** 食べました is shown as 食べました=食べる. */
function cut(text: string): string {
  return readText(index, text)
    .map(({ pieces, words: [word] }) => {
      const surface = pieces.map((piece) => piece.text).join("");
      if (!word) return surface;
      const { spelling } = word.entry;
      return surface === spelling ? surface : `${surface}=${spelling}`;
    })
    .join(" ");
}

function getForms(text: string) {
  const [word] = readText(index, text)[0].words;
  return [word.entry.spelling, ...word.forms];
}

function addReadings(text: string): string {
  return readText(index, text)
    .flatMap(({ pieces }) => pieces)
    .map((piece) =>
      piece.reading ? `${piece.text}(${piece.reading})` : piece.text,
    )
    .join("");
}

describe("cutting a message into words", () => {
  it.each([
    ["とても面白かったです！", "とても 面白かった=面白い です ！"],
    [
      "きょうはなにをしましたか。",
      "きょう=今日 は なに=何 を しました=する か 。",
    ],
    ["わたしはがくせいです", "わたし=私 は がくせい=学生 です"],
    [
      "もっと早く起きればよかった",
      "もっと 早く=早い 起きれば=起きる よかった=良い",
    ],
    ["寒くなってきたね", "寒く=寒い なって=なる きた=来る ね"],
    ["今日は休みます", "今日 は 休みます=休む"],
    ["風邪を引かないでください", "風邪 を 引かないで=引く ください"],
    ["すごーい！", "すごーい=すごい ！"],
    ["N3を頑張りましょう😊", "N3 を 頑張りましょう=頑張る 😊"],
    ["アオイさんは元気？", "アオイ さん は 元気 ？"],
    ["ユキちゃんとスタッフさん", "ユキ ちゃん と スタッフ さん"],
    ["今日田中さんと会った", "今日 田中 さん と 会った=会う"],
    ["健二くんとLinhさん", "健二 くん=君 と Linh さん"],
    ["リンさんの様子", "リン さん の 様子"],
    ["今日君と会う", "今日 君 と 会う"],
    ["注意されました", "注意 されました=する"],
  ])("%s", (text, expected) => {
    expect(cut(text)).toBe(expected);
  });

  it("keeps every character in its place", () => {
    const text = "Hi! ユキです。\nハノイに住んで3年です 😊";
    const tokens = readText(index, text);
    let end = 0;
    for (const { start, pieces } of tokens) {
      expect(start).toBe(end);
      end += pieces.map((piece) => piece.text).join("").length;
    }
    expect(end).toBe(text.length);
  });

  it("offers the other words that are written the same", () => {
    const [{ words }] = readText(index, "開く");
    expect(words.map(({ entry }) => entry.reading)).toEqual(
      expect.arrayContaining(["あく", "ひらく"]),
    );
  });

  it("leaves a name it does not know in one piece", () => {
    const [name] = readText(index, "ミンアンです");
    expect(name).toMatchObject({ pieces: [{ text: "ミンアン" }], words: [] });
  });
});

describe("naming the form of a word", () => {
  it.each([
    ["食べました", ["食べる", "polite", "past"]],
    ["食べたくなかった", ["食べる", "want", "negative", "past"]],
    ["読んでる", ["読む", "progressive"]],
    ["見てみたい", ["見る", "try", "want"]],
    ["忘れてしまいました", ["忘れる", "completely", "polite", "past"]],
    ["話せる", ["話す", "potential"]],
    ["怒られた", ["怒る", "passive", "past"]],
    ["食べられない", ["食べる", "potentialOrPassive", "negative"]],
    ["習わせたい", ["習う", "causative", "want"]],
    ["しなければなりません", ["する", "must"]],
    ["行こう", ["行く", "volitional"]],
    ["行って", ["行く", "te"]],
    ["小さすぎて", ["小さい", "tooMuch", "te"]],
    ["来ない", ["来る", "negative"]],
  ])("%s", (text, expected) => {
    expect(getForms(text)).toEqual(expected);
  });
});

describe("adding furigana", () => {
  it.each([
    ["この漢字の読み方", "この漢字(かんじ)の読(よ)み方(かた)"],
    ["昨日、友だちに会った", "昨日(きのう)、友(とも)だちに会(あ)った"],
    ["来ない、来ます、来る", "来(こ)ない、来(き)ます、来(く)る"],
    ["お母さんを迎えに行く", "お母(かあ)さんを迎(むか)えに行(い)く"],
    ["3時に駅の前で", "3時(じ)に駅(えき)の前(まえ)で"],
    ["何を食べますか、何ですか", "何(なに)を食(た)べますか、何(なん)ですか"],
    // さんぷん and みっか: no furigana is better than a wrong one.
    ["3分と3日", "3分と3日"],
  ])("%s", (text, expected) => {
    expect(addReadings(text)).toBe(expected);
  });
});
