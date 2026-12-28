import type {
  ChatMessageKind,
  CityId,
  ClimbSpot,
  Drawing,
  InterestId,
  JlptLevel,
  MatchGoal,
  NameCard,
  ProfileLook,
  WishColor,
} from "@ie307/contracts";

export type VirtualPartnerSeed = {
  email: string;
  name: string;
  shortJpName: string;
  level: JlptLevel;
  isOnline: boolean;
  city: CityId;
  look: ProfileLook;
  /** They stay where they are, and out of the weekly ranking. */
  climb: ClimbSpot;
  wish: { text: string; color: WishColor };
  /** Cities they have been stamped for, newest first. */
  stamps: readonly CityId[];
  bio: string;
  bioEn: string;
  interests: readonly InterestId[];
  /** What they are up for in a chat. */
  goals: readonly MatchGoal[];
  seedExams: ReadonlyArray<{
    level: JlptLevel;
    correct: number;
    total: number;
    passed: boolean;
  }>;
};

function draw(
  style: Drawing["style"],
  seed: string,
  picks?: Partial<Pick<Drawing, "parts" | "colors">>,
): Drawing {
  return { style, seed, parts: {}, colors: {}, ...picks };
}

function card(
  paper: NameCard["paper"],
  pattern: NameCard["pattern"],
  font: NameCard["font"],
  kana: string,
  seal: [text: string, shape: NameCard["seal"]["shape"], filled: boolean],
): NameCard {
  const [text, shape, filled] = seal;
  return {
    paper,
    pattern,
    font,
    kana,
    seal: { text, shape, filled },
    stamps: [],
  };
}

export const VIRTUAL_PARTNERS: readonly VirtualPartnerSeed[] = [
  {
    email: "aoi.nakamura@jlpt.practice",
    name: "Aoi Nakamura (アオイ)",
    shortJpName: "アオイ",
    level: "N1",
    isOnline: true,
    city: "tokyo",
    climb: { floor: "river", points: 250 },
    wish: { text: "世界中の人と話したい", color: "pink" },
    look: {
      picture: "drawing",
      drawing: draw("jonna", "mochi", {
        parts: { hair: "long", facialHair: null },
        colors: { hair: "#2c282b" },
      }),
      frame: "sakura",
      cover: draw("landscape", "aoi"),
      card: card("sakura", "asanoha", "brush", "ナカムラ アオイ", [
        "中村",
        "round",
        false,
      ]),
      season: "sakura",
    },
    stamps: ["kyoto", "hanoi", "paris", "nara", "sapporo"],
    bio: "Thích đọc tiểu thuyết Nhật, thảo luận tin tức và luyện hội thoại tự nhiên trình độ N1.",
    bioEn:
      "Loves Japanese novels, talking about the news and natural conversation at N1 level.",
    interests: ["books", "culture", "food"],
    goals: ["chat", "correction"],
    seedExams: [
      { level: "N1", correct: 54, total: 60, passed: true },
      { level: "N2", correct: 45, total: 50, passed: true },
    ],
  },
  {
    email: "sora.takahashi@jlpt.practice",
    name: "Sora Takahashi (ソラ)",
    shortJpName: "ソラ",
    level: "N2",
    isOnline: true,
    city: "osaka",
    climb: { floor: "clouds", points: 190 },
    wish: { text: "いい歌を作りたいです", color: "blue" },
    look: {
      picture: "drawing",
      drawing: draw("lorelei", "hana", { parts: { beard: null } }),
      frame: "music",
      cover: draw("waves", "ren"),
      card: card("holo", null, "poster", "タカハシ ソラ", [
        "空",
        "square",
        true,
      ]),
      season: "hotaru",
    },
    stamps: ["tokyo", "hochiminh", "kobe", "taipei"],
    bio: "Đang ôn JLPT N2 và thích giao lưu tiếng Nhật đời thường, phim ảnh và âm nhạc J-Pop.",
    bioEn:
      "Studying for JLPT N2 and happy to chat about everyday life, films and J-Pop.",
    interests: ["music", "movies", "travel"],
    goals: ["chat"],
    seedExams: [
      { level: "N2", correct: 46, total: 50, passed: true },
      { level: "N3", correct: 38, total: 40, passed: true },
    ],
  },
  {
    email: "yuki.tanaka@jlpt.practice",
    name: "Yuki Tanaka (ユキ)",
    shortJpName: "ユキ",
    level: "N3",
    isOnline: true,
    city: "sapporo",
    climb: { floor: "river", points: 90 },
    wish: { text: "N2に合格したい", color: "white" },
    look: {
      picture: "drawing",
      drawing: draw("adventurer", "yuki", { parts: { mouth: "variant30" } }),
      frame: "snow",
      cover: draw("constellation", "yuki"),
      card: card("asagiri", "kikko", "mincho", "タナカ ユキ", [
        "田中",
        "oval",
        false,
      ]),
      season: "yuki",
    },
    stamps: ["nagano", "halong", "seoul"],
    bio: "Yêu thích anime, ẩm thực Nhật Bản và luyện nói tiếng Nhật mỗi ngày cùng bạn mới.",
    bioEn:
      "Loves anime and Japanese food, and practices speaking with new friends every day.",
    interests: ["anime", "food", "photography"],
    goals: ["chat", "exam"],
    seedExams: [
      { level: "N3", correct: 44, total: 50, passed: true },
      { level: "N4", correct: 28, total: 30, passed: true },
    ],
  },
  {
    email: "haruka.sato@jlpt.practice",
    name: "Haruka Sato (ハルカ)",
    shortJpName: "ハルカ",
    level: "N4",
    isOnline: true,
    city: "kyoto",
    climb: { floor: "clouds", points: 80 },
    wish: { text: "毎日がんばります", color: "yellow" },
    look: {
      picture: "drawing",
      drawing: draw("cats", "mochi"),
      frame: "torii",
      cover: draw("patchwork", "kaze"),
      card: card("matcha", "yagasuri", "mincho", "サトウ ハルカ", [
        "佐藤",
        "square",
        true,
      ]),
      season: "momiji",
    },
    stamps: ["osaka", "hue", "fukuoka"],
    bio: "Đang luyện JLPT N4 mỗi tối, thích trao đổi từ vựng và mẫu câu ngắn dễ áp dụng.",
    bioEn:
      "Studies for JLPT N4 every evening and likes trading words and short, useful sentences.",
    interests: ["pets", "manga", "nature"],
    goals: ["exam", "correction"],
    seedExams: [
      { level: "N4", correct: 34, total: 40, passed: true },
      { level: "N5", correct: 25, total: 30, passed: true },
    ],
  },
  {
    email: "kenji.watanabe@jlpt.practice",
    name: "Kenji Watanabe (ケンジ)",
    shortJpName: "ケンジ",
    level: "N5",
    isOnline: true,
    city: "fukuoka",
    climb: { floor: "fuji", points: 74 },
    wish: { text: "新しい友だちがほしい", color: "green" },
    look: {
      picture: "drawing",
      drawing: draw("pixel-art", "kaze", { parts: { beard: null } }),
      frame: "gamer",
      cover: draw("planets", "ren"),
      card: card("sumi", "uroko", "pixel", "ワタナベ ケンジ", [
        "健",
        "square",
        true,
      ]),
      season: null,
    },
    stamps: ["dalat", "tokyo"],
    bio: "Mới bắt đầu hành trình JLPT N5, thích luyện chào hỏi và đặt câu ngắn cùng mọi người.",
    bioEn:
      "Just started on JLPT N5 and enjoys practicing greetings and short sentences with everyone.",
    interests: ["games", "anime", "cooking"],
    goals: ["chat", "exam"],
    seedExams: [
      { level: "N5", correct: 32, total: 35, passed: true },
      { level: "N5", correct: 22, total: 25, passed: true },
    ],
  },
  {
    email: "minhanh.tran@jlpt.practice",
    name: "Trần Minh Anh",
    shortJpName: "ミンアン",
    level: "N5",
    isOnline: true,
    city: "hochiminh",
    climb: { floor: "fuji", points: 50 },
    wish: { text: "日本へ行きたい", color: "pink" },
    look: {
      picture: "drawing",
      drawing: draw("jonna-kids", "sora"),
      frame: "lotus",
      cover: draw("skyline", "aoi"),
      card: card("cover", null, "marker", "ミン・アイン", [
        "明",
        "round",
        true,
      ]),
      season: "sakura",
    },
    stamps: ["osaka", "danang", "singapore"],
    bio: "Sinh viên ở Sài Gòn, mới học bảng chữ cái và muốn có bạn luyện chào hỏi mỗi ngày.",
    bioEn:
      "A student in Saigon who has just learned kana and wants a friend to practice greetings with every day.",
    interests: ["anime", "music", "fashion"],
    goals: ["chat", "exam"],
    seedExams: [{ level: "N5", correct: 27, total: 35, passed: true }],
  },
  {
    email: "quocbao.le@jlpt.practice",
    name: "Lê Quốc Bảo",
    shortJpName: "バオ",
    level: "N3",
    isOnline: true,
    city: "hanoi",
    climb: { floor: "reef", points: 130 },
    wish: { text: "家族が元気でいますように", color: "yellow" },
    look: {
      picture: "drawing",
      drawing: draw("bears", "kenji"),
      frame: "cafe",
      cover: draw("waves", "haruka"),
      card: card("ai", "seigaiha", "poster", "クオック・バオ", [
        "宝",
        "square",
        true,
      ]),
      season: "auto",
    },
    stamps: ["tokyo", "sendai", "haiphong", "munich"],
    bio: "Lập trình viên ở Hà Nội, đang ôn N3 để làm việc với khách hàng Nhật.",
    bioEn:
      "A programmer in Hanoi, studying for N3 to work with Japanese clients.",
    interests: ["technology", "games", "sports"],
    goals: ["exam", "correction"],
    seedExams: [{ level: "N3", correct: 36, total: 50, passed: true }],
  },
  {
    email: "thuha.pham@jlpt.practice",
    name: "Phạm Thu Hà",
    shortJpName: "ハー",
    level: "N4",
    isOnline: true,
    city: "danang",
    climb: { floor: "fuji", points: 98 },
    wish: { text: "桜を見に行きたいです", color: "blue" },
    look: {
      picture: "drawing",
      drawing: draw("dogs", "hana"),
      frame: "sunflowers",
      cover: draw("landscape", "umi"),
      card: card("washi", "seigaiha", "marker", "トゥー・ハー", [
        "河",
        "oval",
        true,
      ]),
      season: "hotaru",
    },
    stamps: ["naha", "hoian"],
    bio: "Thích chụp ảnh biển Đà Nẵng, đang tập viết nhật ký bằng tiếng Nhật và cần người sửa câu.",
    bioEn:
      "Likes taking photos of the sea in Da Nang, is starting a diary in Japanese and would love some corrections.",
    interests: ["photography", "travel", "nature"],
    goals: ["correction", "chat"],
    seedExams: [{ level: "N4", correct: 26, total: 40, passed: true }],
  },
  {
    email: "giahuy.nguyen@jlpt.practice",
    name: "Nguyễn Gia Huy",
    shortJpName: "フイ",
    level: "N2",
    isOnline: true,
    city: "hochiminh",
    climb: { floor: "reef", points: 55 },
    wish: { text: "漢字を全部おぼえたい", color: "green" },
    look: {
      picture: "drawing",
      drawing: draw("critters", "tora"),
      frame: "bookworm",
      cover: draw("constellation", "kaze"),
      card: card("kinpaku", "shippo", "brush", "ザー・フイ", [
        "輝",
        "square",
        false,
      ]),
      season: "momiji",
    },
    stamps: ["kyoto", "hiroshima", "cantho", "sydney"],
    bio: "Đang ôn N2, thích đọc manga bản gốc và nói chuyện về phim Nhật.",
    bioEn:
      "Studying for N2, likes reading manga in the original and talking about Japanese films.",
    interests: ["manga", "movies", "books"],
    goals: ["exam", "chat"],
    seedExams: [{ level: "N2", correct: 37, total: 50, passed: true }],
  },
  {
    email: "mei.lin@jlpt.practice",
    name: "Mei Lin",
    shortJpName: "メイ",
    level: "N3",
    isOnline: true,
    city: "taipei",
    climb: { floor: "palace", points: 160 },
    wish: { text: "日本で働けますように", color: "white" },
    look: {
      picture: "drawing",
      drawing: draw("lorelei", "ren", { parts: { beard: null } }),
      frame: "butterflies",
      cover: draw("planets", "yuki"),
      card: card("fuji", "ichimatsu", "mincho", "メイ・リン", [
        "林",
        "round",
        false,
      ]),
      season: "sakura",
    },
    stamps: ["kyoto", "kanazawa", "hongkong"],
    bio: "Sống ở Đài Bắc, thích nấu món Nhật và đi du lịch Kyoto mỗi năm.",
    bioEn:
      "Lives in Taipei, likes cooking Japanese food and travels to Kyoto every year.",
    interests: ["cooking", "travel", "culture"],
    goals: ["chat"],
    seedExams: [{ level: "N3", correct: 40, total: 50, passed: true }],
  },
];

const GENERAL_REPLIES: ReadonlyArray<{
  content: string;
  correction?: string;
}> = [
  {
    content:
      "なるほど、とてもいいですね！もう少し詳しく教えてもらえますか？短い日本語でも大丈夫ですよ。",
  },
  {
    content:
      "わあ、楽しそう！ちなみに普段は毎日どのくらい日本語を勉強していますか？",
  },
  {
    content:
      "自然な日本語ですね！もし日本に行ったら、一番行ってみたい場所はどこですか？",
  },
  {
    content:
      "すごくよく伝わりました！次のJLPTに向けて、一緒に少しずつ会話に慣れていきましょうね。",
  },
];

const PHOTO_REPLIES = [
  "すてきな写真ですね！📷 これは何ですか？日本語で説明してみてください。",
  "わあ、いい写真！😊 どこで撮りましたか？",
  "おもしろい写真ですね！いつ撮ったんですか？もっと教えてください。",
];

export function generateVirtualReply(
  userMessage: string,
  turnIndex: number,
  partnerShortName: string,
  kind: ChatMessageKind = "text",
): { content: string; correction: string | null } {
  if (kind === "gif") {
    return {
      content: "あはは、このGIF面白いですね！😆 今どんな気分ですか？",
      correction: null,
    };
  }
  if (kind === "sticker") {
    return {
      content: "かわいいスタンプですね！😄 日本語でも気持ちを教えてください。",
      correction: null,
    };
  }

  if (kind === "image") {
    return {
      content: PHOTO_REPLIES[turnIndex % PHOTO_REPLIES.length],
      correction: null,
    };
  }

  if (kind === "voice") {
    return {
      content:
        "ボイスメッセージありがとうございます！🎧 同じことを文字でも書いてみませんか？聞くのと書くの、両方の練習になりますよ。",
      correction: null,
    };
  }

  const lower = userMessage.toLowerCase();

  if (
    /はじめまして|こんにちは|こんばんは|おはよう|よろしく|xin chào|chào|hello|\bhi\b/.test(
      lower,
    )
  ) {
    return {
      content: `こんにちは！${partnerShortName}です 😊 こちらこそよろしくお願いします！今どのJLPTレベルを目指していますか？`,
      correction: null,
    };
  }

  if (/ありがとう|感謝|cảm ơn|thanks|thank you/.test(lower)) {
    return {
      content: "どういたしまして！また一緒にたくさん日本語で話しましょうね。",
      correction: null,
    };
  }

  if (
    /jlpt|\bn[1-5]\b|勉強|漢字|kanji|文法|語彙|試験|học|thi|ngữ pháp|từ vựng/.test(
      lower,
    )
  ) {
    return {
      content:
        "JLPTの勉強、頑張っていますね！語彙・文法・読解・聴解の中で、どれが一番得意ですか？",
      correction: null,
    };
  }

  if (
    /食べ|ラーメン|寿司|カフェ|コーヒー|抹茶|美味しい|料理|ăn|uống|phở|food|ramen|sushi/.test(
      lower,
    )
  ) {
    return {
      content:
        "わあ、美味しそうですね！🍜 私もラーメンと抹茶ラテが大好きです。おすすめのお店はありますか？",
      correction: null,
    };
  }

  if (
    /アニメ|映画|音楽|ゲーム|漫画|趣味|旅行|日本|東京|大阪|anime|phim|nhạc|nhật/.test(
      lower,
    )
  ) {
    return {
      content:
        "いいですね！アニメや映画は自然な表現がたくさん出てくるので勉強にもぴったりですよね 🎬 最近のおすすめは何ですか？",
      correction: null,
    };
  }

  if (/私名前は|わたし名前は/.test(userMessage)) {
    return {
      content: "素敵なお名前ですね！よろしくお願いします 😊",
      correction: "私の名前は〜です（助詞「の」を入れると自然です）",
    };
  }

  if (/[?？]|ですか|かな|何|なに|どう/.test(userMessage)) {
    return {
      content:
        "いい質問ですね！私は毎日5分だけでも声に出して日本語を読むようにしています。今日の出来事も日本語で話してみてください！",
      correction: null,
    };
  }

  if (
    /[\u{1F300}-\u{1FAFF}]/u.test(userMessage) &&
    userMessage.trim().length <= 6
  ) {
    return {
      content:
        "いいリアクションですね！😄 今日も一緒に楽しく日本語で話しましょう！",
      correction: null,
    };
  }

  const pick = GENERAL_REPLIES[turnIndex % GENERAL_REPLIES.length];
  return {
    content: pick.content,
    correction: pick.correction ?? null,
  };
}
