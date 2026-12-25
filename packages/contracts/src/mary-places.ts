import { z } from "zod";

export type RubyPart = { text: string; ruby?: string };

type Place = {
  ring: 1 | 2 | 3 | 4 | 5;
  parts: readonly RubyPart[];
  romaji: string;
  vi: string;
  en: string;
  heard: readonly string[];
};

export const MARY_RINGS = 5;

export const MARY_PLACE_IDS = [
  "airport",
  "station",
  "harbor",
  "zoo",
  "factory",
  "policeBox",
  "hospital",
  "park",
  "school",
  "temple",
  "bridge",
  "store",
  "crossing",
  "busStop",
  "parking",
  "stairs",
  "elevator",
  "roof",
  "garden",
  "frontDoor",
  "kitchen",
  "bath",
  "closet",
  "underBed",
  "window",
] as const;
export const maryPlaceIdSchema = z.enum(MARY_PLACE_IDS);
export type MaryPlaceId = z.infer<typeof maryPlaceIdSchema>;

export const MARY_PLACES: Record<MaryPlaceId, Place> = {
  airport: {
    ring: 5,
    parts: [{ text: "空港", ruby: "くうこう" }],
    romaji: "kūkō",
    vi: "sân bay",
    en: "airport",
    heard: ["空港", "くうこう"],
  },
  station: {
    ring: 5,
    parts: [{ text: "駅", ruby: "えき" }],
    romaji: "eki",
    vi: "nhà ga",
    en: "station",
    heard: ["駅", "えき", "液", "易"],
  },
  harbor: {
    ring: 5,
    parts: [{ text: "港", ruby: "みなと" }],
    romaji: "minato",
    vi: "bến cảng",
    en: "harbor",
    heard: ["港", "みなと", "湊", "港区"],
  },
  zoo: {
    ring: 5,
    parts: [{ text: "動物園", ruby: "どうぶつえん" }],
    romaji: "dōbutsuen",
    vi: "sở thú",
    en: "zoo",
    heard: ["動物園", "どうぶつえん", "どうぶつ園"],
  },
  factory: {
    ring: 5,
    parts: [{ text: "工場", ruby: "こうじょう" }],
    romaji: "kōjō",
    vi: "nhà máy",
    en: "factory",
    heard: ["工場", "こうじょう", "こうば", "向上", "口上"],
  },
  policeBox: {
    ring: 4,
    parts: [{ text: "交番", ruby: "こうばん" }],
    romaji: "kōban",
    vi: "đồn cảnh sát",
    en: "police box",
    heard: ["交番", "こうばん", "降板", "鋼板"],
  },
  hospital: {
    ring: 4,
    parts: [{ text: "病院", ruby: "びょういん" }],
    romaji: "byōin",
    vi: "bệnh viện",
    en: "hospital",
    heard: ["病院", "びょういん"],
  },
  park: {
    ring: 4,
    parts: [{ text: "公園", ruby: "こうえん" }],
    romaji: "kōen",
    vi: "công viên",
    en: "park",
    heard: ["公園", "こうえん", "講演", "公演", "後援"],
  },
  school: {
    ring: 4,
    parts: [{ text: "学校", ruby: "がっこう" }],
    romaji: "gakkō",
    vi: "trường học",
    en: "school",
    heard: ["学校", "がっこう"],
  },
  temple: {
    ring: 4,
    parts: [{ text: "お" }, { text: "寺", ruby: "てら" }],
    romaji: "otera",
    vi: "chùa",
    en: "temple",
    heard: ["お寺", "おてら", "寺", "てら"],
  },
  bridge: {
    ring: 3,
    parts: [
      { text: "橋", ruby: "はし" },
      { text: "の" },
      { text: "上", ruby: "うえ" },
    ],
    romaji: "hashi no ue",
    vi: "trên cầu",
    en: "on the bridge",
    heard: ["橋の上", "はしの上", "はしのうえ", "橋のうえ", "端の上", "箸の上"],
  },
  store: {
    ring: 3,
    parts: [{ text: "コンビニの" }, { text: "前", ruby: "まえ" }],
    romaji: "konbini no mae",
    vi: "trước cửa hàng tiện lợi",
    en: "in front of the convenience store",
    heard: ["コンビニの前", "コンビニのまえ", "コンビニ前", "コンビニまえ"],
  },
  crossing: {
    ring: 3,
    parts: [{ text: "踏切", ruby: "ふみきり" }],
    romaji: "fumikiri",
    vi: "chỗ chắn tàu",
    en: "level crossing",
    heard: ["踏切", "踏み切り", "ふみきり", "踏みきり", "踏切り"],
  },
  busStop: {
    ring: 3,
    parts: [{ text: "バス" }, { text: "停", ruby: "てい" }],
    romaji: "basutei",
    vi: "trạm xe buýt",
    en: "bus stop",
    heard: ["バス停", "バスてい", "バス亭", "バス邸"],
  },
  parking: {
    ring: 3,
    parts: [{ text: "駐車場", ruby: "ちゅうしゃじょう" }],
    romaji: "chūshajō",
    vi: "bãi đỗ xe",
    en: "parking lot",
    heard: ["駐車場", "ちゅうしゃじょう", "駐車じょう"],
  },
  stairs: {
    ring: 2,
    parts: [{ text: "階段", ruby: "かいだん" }],
    romaji: "kaidan",
    vi: "cầu thang",
    en: "stairs",
    heard: ["階段", "かいだん", "怪談", "会談"],
  },
  elevator: {
    ring: 2,
    parts: [{ text: "エレベーターの" }, { text: "中", ruby: "なか" }],
    romaji: "erebētā no naka",
    vi: "trong thang máy",
    en: "in the elevator",
    heard: [
      "エレベーターの中",
      "エレベーターのなか",
      "エレベータの中",
      "エレベーター中",
    ],
  },
  roof: {
    ring: 2,
    parts: [{ text: "屋上", ruby: "おくじょう" }],
    romaji: "okujō",
    vi: "sân thượng",
    en: "rooftop",
    heard: ["屋上", "おくじょう"],
  },
  garden: {
    ring: 2,
    parts: [{ text: "庭", ruby: "にわ" }],
    romaji: "niwa",
    vi: "sân vườn",
    en: "garden",
    heard: ["庭", "にわ", "二羽", "お庭"],
  },
  frontDoor: {
    ring: 2,
    parts: [{ text: "ドアの" }, { text: "前", ruby: "まえ" }],
    romaji: "doa no mae",
    vi: "trước cửa",
    en: "at the front door",
    heard: ["ドアの前", "ドアのまえ", "ドア前"],
  },
  kitchen: {
    ring: 1,
    parts: [{ text: "台所", ruby: "だいどころ" }],
    romaji: "daidokoro",
    vi: "nhà bếp",
    en: "kitchen",
    heard: ["台所", "だいどころ", "台どころ"],
  },
  bath: {
    ring: 1,
    parts: [{ text: "お" }, { text: "風呂", ruby: "ふろ" }],
    romaji: "ofuro",
    vi: "phòng tắm",
    en: "bath",
    heard: ["お風呂", "おふろ", "風呂", "ふろ", "お風呂場"],
  },
  closet: {
    ring: 1,
    parts: [
      { text: "押", ruby: "お" },
      { text: "し" },
      { text: "入", ruby: "い" },
      { text: "れの" },
      { text: "中", ruby: "なか" },
    ],
    romaji: "oshiire no naka",
    vi: "trong tủ âm tường",
    en: "in the closet",
    heard: [
      "押し入れの中",
      "押入れの中",
      "押入の中",
      "おしいれの中",
      "おしいれのなか",
      "押し入れのなか",
    ],
  },
  underBed: {
    ring: 1,
    parts: [{ text: "ベッドの" }, { text: "下", ruby: "した" }],
    romaji: "beddo no shita",
    vi: "gầm giường",
    en: "under the bed",
    heard: ["ベッドの下", "ベットの下", "ベッドのした", "ベットのした"],
  },
  window: {
    ring: 1,
    parts: [
      { text: "窓", ruby: "まど" },
      { text: "の" },
      { text: "外", ruby: "そと" },
    ],
    romaji: "mado no soto",
    vi: "ngoài cửa sổ",
    en: "outside the window",
    heard: ["窓の外", "まどの外", "窓のそと", "まどのそと"],
  },
};

export function toWord(parts: readonly RubyPart[]): string {
  return parts.map(({ text }) => text).join("");
}

export function toReading(parts: readonly RubyPart[]): string {
  return parts.map(({ text, ruby }) => ruby ?? text).join("");
}
