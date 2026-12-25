import { z } from "zod";

type HuntWord = {
  /** As it is usually written. */
  word: string;
  reading: string;
  en: string;
  vi: string;
};

/**
 * What players can be sent to find. Only things that are safe to run for and
 * that most homes, schools or offices have.
 */
export const HUNT_OBJECTS = {
  shoes: { word: "靴", reading: "くつ", en: "shoes", vi: "giày" },
  slippers: {
    word: "スリッパ",
    reading: "スリッパ",
    en: "slippers",
    vi: "dép",
  },
  chair: { word: "椅子", reading: "いす", en: "chair", vi: "ghế" },
  table: { word: "机", reading: "つくえ", en: "desk or table", vi: "bàn" },
  hat: { word: "帽子", reading: "ぼうし", en: "hat", vi: "mũ" },
  glasses: { word: "眼鏡", reading: "めがね", en: "glasses", vi: "kính mắt" },
  bottle: { word: "ボトル", reading: "ボトル", en: "bottle", vi: "chai" },
  cup: { word: "コップ", reading: "コップ", en: "cup", vi: "cốc" },
  bag: { word: "鞄", reading: "かばん", en: "bag", vi: "cặp, túi xách" },
  plate: { word: "お皿", reading: "おさら", en: "plate", vi: "đĩa" },
  bowl: { word: "お椀", reading: "おわん", en: "bowl", vi: "bát" },
  book: { word: "本", reading: "ほん", en: "book", vi: "sách" },
  box: { word: "箱", reading: "はこ", en: "box", vi: "hộp" },
  flower: { word: "花", reading: "はな", en: "flower", vi: "hoa" },
  pillow: { word: "枕", reading: "まくら", en: "pillow", vi: "gối" },
  umbrella: { word: "傘", reading: "かさ", en: "umbrella", vi: "ô, dù" },
  clock: {
    word: "時計",
    reading: "とけい",
    en: "clock or watch",
    vi: "đồng hồ",
  },
  trashCan: {
    word: "ゴミ箱",
    reading: "ごみばこ",
    en: "trash can",
    vi: "thùng rác",
  },
  sofa: { word: "ソファー", reading: "ソファー", en: "sofa", vi: "ghế sofa" },
  basket: { word: "籠", reading: "かご", en: "basket", vi: "giỏ" },
  pen: { word: "ペン", reading: "ペン", en: "pen or pencil", vi: "bút" },
  phone: { word: "電話", reading: "でんわ", en: "phone", vi: "điện thoại" },
  towel: { word: "タオル", reading: "タオル", en: "towel", vi: "khăn" },
  toy: {
    word: "ぬいぐるみ",
    reading: "ぬいぐるみ",
    en: "stuffed toy",
    vi: "thú bông",
  },
  computer: {
    word: "パソコン",
    reading: "パソコン",
    en: "laptop",
    vi: "máy tính xách tay",
  },
  screen: {
    word: "テレビ",
    reading: "テレビ",
    en: "TV or monitor",
    vi: "TV, màn hình",
  },
  bed: { word: "ベッド", reading: "ベッド", en: "bed", vi: "giường" },
  mirror: { word: "鏡", reading: "かがみ", en: "mirror", vi: "gương" },
  apple: { word: "りんご", reading: "りんご", en: "apple", vi: "táo" },
  banana: { word: "バナナ", reading: "バナナ", en: "banana", vi: "chuối" },
  fork: { word: "フォーク", reading: "フォーク", en: "fork", vi: "nĩa" },
  spoon: { word: "スプーン", reading: "スプーン", en: "spoon", vi: "thìa" },
  chopsticks: { word: "箸", reading: "はし", en: "chopsticks", vi: "đũa" },
  pot: { word: "鍋", reading: "なべ", en: "cooking pot", vi: "nồi" },
  hanger: {
    word: "ハンガー",
    reading: "ハンガー",
    en: "clothes hanger",
    vi: "móc áo",
  },
  keyboard: {
    word: "キーボード",
    reading: "キーボード",
    en: "keyboard",
    vi: "bàn phím",
  },
  mouse: {
    word: "マウス",
    reading: "マウス",
    en: "computer mouse",
    vi: "chuột máy tính",
  },
  fan: {
    word: "扇風機",
    reading: "せんぷうき",
    en: "electric fan",
    vi: "quạt điện",
  },
  remote: {
    word: "リモコン",
    reading: "リモコン",
    en: "remote control",
    vi: "điều khiển từ xa",
  },
  fridge: {
    word: "冷蔵庫",
    reading: "れいぞうこ",
    en: "refrigerator",
    vi: "tủ lạnh",
  },
  tissue: {
    word: "ティッシュ",
    reading: "ティッシュ",
    en: "tissues",
    vi: "khăn giấy",
  },
  toothbrush: {
    word: "歯ブラシ",
    reading: "はブラシ",
    en: "toothbrush",
    vi: "bàn chải đánh răng",
  },
  egg: { word: "卵", reading: "たまご", en: "egg", vi: "trứng" },
  key: { word: "鍵", reading: "かぎ", en: "key", vi: "chìa khóa" },
  wallet: { word: "財布", reading: "さいふ", en: "wallet", vi: "ví" },
  headphones: {
    word: "ヘッドホン",
    reading: "ヘッドホン",
    en: "headphones",
    vi: "tai nghe",
  },
  lamp: { word: "ランプ", reading: "ランプ", en: "lamp", vi: "đèn" },
} as const satisfies Record<string, HuntWord>;

export type HuntObjectId = keyof typeof HUNT_OBJECTS;

export const HUNT_OBJECT_IDS = Object.keys(HUNT_OBJECTS) as [
  HuntObjectId,
  ...HuntObjectId[],
];
export const huntObjectIdSchema = z.enum(HUNT_OBJECT_IDS);
