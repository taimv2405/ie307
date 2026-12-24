import type { ChatMessageKind, CityId, JlptLevel } from "@ie307/contracts";

export type VirtualPartnerSeed = {
  email: string;
  name: string;
  shortJpName: string;
  level: JlptLevel;
  isOnline: boolean;
  city: CityId;
  bio: string;
  interests: readonly string[];
  greetingJp: string;
  seedExams: ReadonlyArray<{
    level: JlptLevel;
    correct: number;
    total: number;
    passed: boolean;
  }>;
};

export const VIRTUAL_PARTNERS: readonly VirtualPartnerSeed[] = [
  {
    email: "aoi.nakamura@jlpt.practice",
    name: "Aoi Nakamura (アオイ)",
    shortJpName: "アオイ",
    level: "N1",
    isOnline: true,
    city: "tokyo",
    bio: "Thích đọc tiểu thuyết Nhật, thảo luận tin tức và luyện hội thoại tự nhiên trình độ N1.",
    interests: ["JLPT N1", "Tiểu thuyết Nhật", "Cà phê", "Tokyo"],
    greetingJp:
      "こんにちは！アオイです。今日はどんなテーマで日本語を話しましょうか？",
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
    bio: "Đang ôn JLPT N2 và thích giao lưu tiếng Nhật đời thường, phim ảnh và âm nhạc J-Pop.",
    interests: ["JLPT N2", "J-Pop", "Phim Nhật", "Du lịch"],
    greetingJp:
      "はじめまして、ソラです！気軽に日本語でフリートークしましょう 😊",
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
    bio: "Yêu thích anime, ẩm thực Nhật Bản và luyện nói tiếng Nhật mỗi ngày cùng bạn mới.",
    interests: ["JLPT N3", "Anime", "Ramen & Matcha", "Hội thoại"],
    greetingJp:
      "はじめまして！ユキです。一緒に日本語を練習できてうれしいです！",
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
    bio: "Đang luyện JLPT N4 mỗi tối, thích trao đổi từ vựng và mẫu câu ngắn dễ áp dụng.",
    interests: ["JLPT N4", "Kanji", "Nghe hiểu", "Mèo"],
    greetingJp:
      "こんにちは！ハルカです。よろしくお願いします！最近どんな勉強をしていますか？",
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
    bio: "Mới bắt đầu hành trình JLPT N5, thích luyện chào hỏi và đặt câu ngắn cùng mọi người.",
    interests: ["JLPT N5", "Game", "Ẩm thực", "Từ vựng cơ bản"],
    greetingJp:
      "はじめまして！ケンジです。ゆっくり簡単な日本語で話しましょう！",
    seedExams: [
      { level: "N5", correct: 32, total: 35, passed: true },
      { level: "N5", correct: 22, total: 25, passed: true },
    ],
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
