import type { ClimbFloor } from "./climb.js";
import * as hidden from "./hidden-words.js";

export type ClimbWord = {
  text: string;
  reading: string;
  vi: string;
  en: string;
  /** Contains `text` as it is written above. */
  example: string;
  exampleVi: string;
  exampleEn: string;
};

export type Row = [
  text: string,
  reading: string,
  vi: string,
  en: string,
  example: string,
  exampleVi: string,
  exampleEn: string,
];

const toWord = ([
  text,
  reading,
  vi,
  en,
  example,
  exampleVi,
  exampleEn,
]: Row): ClimbWord => ({
  text,
  reading,
  vi,
  en,
  example,
  exampleVi,
  exampleEn,
});

const WEATHER: Row[] = [
  [
    "空",
    "そら",
    "bầu trời",
    "sky",
    "今日は空がきれいです。",
    "Hôm nay bầu trời đẹp.",
    "The sky is beautiful today.",
  ],
  [
    "雲",
    "くも",
    "mây",
    "cloud",
    "白い雲が見えます。",
    "Nhìn thấy đám mây trắng.",
    "I can see a white cloud.",
  ],
  [
    "風",
    "かぜ",
    "gió",
    "wind",
    "風が強いですね。",
    "Gió mạnh nhỉ.",
    "The wind is strong, isn't it?",
  ],
  [
    "雨",
    "あめ",
    "mưa",
    "rain",
    "明日は雨が降ります。",
    "Ngày mai trời mưa.",
    "It will rain tomorrow.",
  ],
  [
    "晴れ",
    "はれ",
    "trời nắng ráo",
    "clear weather",
    "週末は晴れです。",
    "Cuối tuần trời nắng ráo.",
    "It will be clear at the weekend.",
  ],
  [
    "雪",
    "ゆき",
    "tuyết",
    "snow",
    "山に雪があります。",
    "Trên núi có tuyết.",
    "There is snow on the mountain.",
  ],
  [
    "虹",
    "にじ",
    "cầu vồng",
    "rainbow",
    "雨の後に虹が出ました。",
    "Sau mưa cầu vồng hiện ra.",
    "A rainbow came out after the rain.",
  ],
  [
    "霧",
    "きり",
    "sương mù",
    "fog",
    "朝は霧が深いです。",
    "Buổi sáng sương mù dày.",
    "The fog is thick in the morning.",
  ],
  [
    "雷",
    "かみなり",
    "sấm sét",
    "thunder",
    "雷の音が聞こえます。",
    "Nghe thấy tiếng sấm.",
    "I can hear thunder.",
  ],
  [
    "嵐",
    "あらし",
    "bão tố",
    "storm",
    "嵐の前は静かです。",
    "Trước cơn bão trời lặng yên.",
    "It is quiet before the storm.",
  ],
];

const SEA: Row[] = [
  [
    "海",
    "うみ",
    "biển",
    "sea",
    "夏は海へ行きます。",
    "Mùa hè tôi đi biển.",
    "I go to the sea in summer.",
  ],
  [
    "波",
    "なみ",
    "sóng",
    "wave",
    "今日は波が高いです。",
    "Hôm nay sóng cao.",
    "The waves are high today.",
  ],
  [
    "砂",
    "すな",
    "cát",
    "sand",
    "砂がとても白いです。",
    "Cát rất trắng.",
    "The sand is very white.",
  ],
  [
    "貝",
    "かい",
    "vỏ sò",
    "shell",
    "きれいな貝を見つけました。",
    "Tôi tìm được một vỏ sò đẹp.",
    "I found a beautiful shell.",
  ],
  [
    "島",
    "しま",
    "đảo",
    "island",
    "あの島まで泳ぎます。",
    "Tôi bơi tới hòn đảo kia.",
    "I will swim to that island.",
  ],
  [
    "魚",
    "さかな",
    "cá",
    "fish",
    "小さい魚がたくさんいます。",
    "Có rất nhiều cá nhỏ.",
    "There are many small fish.",
  ],
  [
    "泡",
    "あわ",
    "bong bóng",
    "bubble",
    "白い泡が上がります。",
    "Bong bóng trắng nổi lên.",
    "White bubbles rise.",
  ],
  [
    "珊瑚",
    "さんご",
    "san hô",
    "coral",
    "珊瑚は動物です。",
    "San hô là động vật.",
    "Coral is an animal.",
  ],
  [
    "亀",
    "かめ",
    "rùa",
    "turtle",
    "亀はゆっくり泳ぎます。",
    "Rùa bơi chậm rãi.",
    "Turtles swim slowly.",
  ],
  [
    "深い",
    "ふかい",
    "sâu",
    "deep",
    "この海はとても深いです。",
    "Vùng biển này rất sâu.",
    "This sea is very deep.",
  ],
];

/** One word waits at each station of these floors and becomes a card. */
export const CLIMB_WORDS: Partial<Record<ClimbFloor, readonly ClimbWord[]>> = {
  clouds: WEATHER.map(toWord),
  reef: SEA.map(toWord),
  ship: hidden.SHIP.map(toWord),
  ruins: hidden.RUINS.map(toWord),
  deep: hidden.DEEP.map(toWord),
  volcano: hidden.VOLCANO.map(toWord),
  trench: hidden.TRENCH.map(toWord),
  catfish: hidden.CATFISH.map(toWord),
  roots: hidden.ROOTS.map(toWord),
  terminus: hidden.TERMINUS.map(toWord),
};
