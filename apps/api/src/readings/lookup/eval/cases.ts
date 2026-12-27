export type LookupCase = {
  group: string;
  marked: string;
  headword: string | null;
  meanings: string[];
};

const PLAIN = "Từ thường";
const INFLECTED = "Từ biến hình";
const SENSE = "Từ nhiều nghĩa";
const HOMOGRAPH = "Từ đồng âm, nhiều cách đọc";
const PARTICLE = "Trợ từ";
const NAME = "Tên riêng";
const PHOTO = "Ảnh quét sai chữ";

export const LOOKUP_CASES: LookupCase[] = [
  {
    group: PLAIN,
    marked: "地震のときにどう[行動]すれば良いか考えましょう。",
    headword: "行動",
    meanings: ["hành động", "ứng xử"],
  },
  {
    group: PLAIN,
    marked: "必要な物を[あらかじめ]準備しておくことが大切です。",
    headword: "あらかじめ",
    meanings: ["trước", "sẵn"],
  },
  {
    group: PLAIN,
    marked: "大雨のため、住民は体育館に[避難]した。",
    headword: "避難",
    meanings: ["sơ tán", "lánh nạn", "tránh nạn", "di tản", "tản cư"],
  },
  {
    group: INFLECTED,
    marked: "昨日、友だちと映画を[見ました]。",
    headword: "見る",
    meanings: ["xem"],
  },
  {
    group: INFLECTED,
    marked: "母に部屋を[片付けさせられた]。",
    headword: "片付ける",
    meanings: ["dọn"],
  },
  {
    group: SENSE,
    marked: "夜になると、駅前の店が明かりを[つける]。",
    headword: "つける",
    meanings: ["bật", "thắp"],
  },
  {
    group: SENSE,
    marked: "彼は風邪を[ひいて]、学校を休んだ。",
    headword: "引く",
    meanings: ["bị", "mắc", "nhiễm"],
  },
  {
    group: SENSE,
    marked: "駅から家までタクシーで千円[かかりました]。",
    headword: "かかる",
    meanings: ["tốn", "mất", "hết"],
  },
  {
    group: SENSE,
    marked: "この薬はよく[効く]。",
    headword: "効く",
    meanings: ["hiệu", "công dụng", "tác dụng"],
  },
  {
    group: HOMOGRAPH,
    marked: "日本人は[はし]でご飯を食べます。",
    headword: "箸",
    meanings: ["đũa"],
  },
  {
    group: HOMOGRAPH,
    marked: "この料理は少し[辛い]ですが、おいしいです。",
    headword: "辛い",
    meanings: ["cay"],
  },
  {
    group: PARTICLE,
    marked: "図書館[で]本を読みます。",
    headword: "で",
    meanings: ["nơi", "ở", "tại"],
  },
  {
    group: NAME,
    marked: "夏休みに[リン]さんと京都へ行きました。",
    headword: null,
    meanings: ["tên"],
  },
  {
    group: PHOTO,
    marked: "とるべき[行動]をあらかじめ想療しておくことが大切です。",
    headword: "行動",
    meanings: ["hành động", "việc"],
  },
];
