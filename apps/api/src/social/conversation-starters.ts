import type { JlptLevel } from "@ie307/contracts";

export type ConversationStarter = {
  jp: string;
  vi: string;
  en: string;
};

const STARTERS: Record<JlptLevel, ConversationStarter[]> = {
  N5: [
    {
      jp: "はじめまして！好きな食べ物は何ですか？",
      vi: "Rất vui được gặp bạn! Món ăn yêu thích của bạn là gì?",
      en: "Nice to meet you! What is your favorite food?",
    },
    {
      jp: "週末はいつも何をしますか？",
      vi: "Cuối tuần bạn thường làm gì?",
      en: "What do you usually do on weekends?",
    },
    {
      jp: "日本語の勉強は楽しいですか？毎日どのくらい勉強しますか？",
      vi: "Học tiếng Nhật có vui không? Mỗi ngày bạn học bao lâu?",
      en: "Is studying Japanese fun? How long do you study each day?",
    },
  ],
  N4: [
    {
      jp: "日本へ行ったら、一番行きたい場所はどこですか？",
      vi: "Nếu sang Nhật, nơi bạn muốn đi nhất là đâu?",
      en: "If you go to Japan, where do you want to visit most?",
    },
    {
      jp: "最近見た映画やアニメでおすすめはありますか？",
      vi: "Gần đây bạn có phim hay anime nào muốn giới thiệu không?",
      en: "Any movies or anime you watched recently that you'd recommend?",
    },
    {
      jp: "日本語を勉強しようと思ったきっかけは何ですか？",
      vi: "Cơ duyên nào khiến bạn quyết định học tiếng Nhật?",
      en: "What inspired you to start learning Japanese?",
    },
  ],
  N3: [
    {
      jp: "仕事や勉強のストレスをどうやって解消していますか？",
      vi: "Bạn thường giải tỏa căng thẳng công việc/học tập bằng cách nào?",
      en: "How do you relieve stress from work or study?",
    },
    {
      jp: "日本語のリスニングを上達させるコツはありますか？",
      vi: "Bạn có bí quyết nào để cải thiện kỹ năng nghe tiếng Nhật không?",
      en: "Do you have any tips for improving Japanese listening skills?",
    },
    {
      jp: "一人旅と友達との旅行、どちらが好きですか？",
      vi: "Giữa du lịch một mình và đi cùng bạn bè, bạn thích kiểu nào hơn?",
      en: "Do you prefer solo travel or traveling with friends?",
    },
  ],
  N2: [
    {
      jp: "リモートワークと出社、それぞれのメリットは何だと思いますか？",
      vi: "Bạn nghĩ làm việc từ xa và lên văn phòng mỗi kiểu có lợi thế gì?",
      en: "What do you think are the pros of remote work vs. office work?",
    },
    {
      jp: "AIが語学学習をどのように変えていくと思いますか？",
      vi: "Bạn nghĩ AI sẽ thay đổi việc học ngoại ngữ như thế nào?",
      en: "How do you think AI will change language learning?",
    },
  ],
  N1: [
    {
      jp: "異文化を理解するうえで最も大切な姿勢は何だと思いますか？",
      vi: "Theo bạn, thái độ quan trọng nhất để thấu hiểu văn hóa khác là gì?",
      en: "What attitude do you think matters most in understanding other cultures?",
    },
    {
      jp: "現代社会におけるデジタルデトックスの必要性についてどう考えますか？",
      vi: "Bạn nghĩ sao về sự cần thiết của việc cai thiết bị số trong xã hội hiện đại?",
      en: "What are your thoughts on the need for digital detox in modern society?",
    },
  ],
};

export function pickConversationStarter(
  level: JlptLevel,
  excludeJp?: string,
): ConversationStarter {
  const pool = STARTERS[level];
  const filtered = excludeJp
    ? pool.filter((item) => item.jp !== excludeJp)
    : pool;
  const candidates = filtered.length > 0 ? filtered : pool;
  return candidates[Math.floor(Math.random() * candidates.length)] ?? pool[0];
}
