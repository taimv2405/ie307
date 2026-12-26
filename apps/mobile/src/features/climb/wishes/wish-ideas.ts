import type { JlptLevel } from "@ie307/contracts";

type Idea = { text: string; vi: string; en: string };

/** Short lines to start from; the exam is the learner's own next one. */
export function getWishIdeas(level: JlptLevel): Idea[] {
  return [
    {
      text: `${level}に合格できますように`,
      vi: `Mong mình đậu ${level}`,
      en: `May I pass ${level}`,
    },
    {
      text: "日本へ行けますように",
      vi: "Mong được tới Nhật",
      en: "May I get to Japan",
    },
    {
      text: "友だちがたくさんできますように",
      vi: "Mong có thật nhiều bạn",
      en: "May I make many friends",
    },
    {
      text: "漢字が読めるようになりたい",
      vi: "Muốn đọc được Kanji",
      en: "I want to be able to read kanji",
    },
    {
      text: "毎日べんきょうをつづけます",
      vi: "Ngày nào mình cũng sẽ học",
      en: "I will keep studying every day",
    },
    {
      text: "日本語で夢が見たい",
      vi: "Muốn mơ bằng tiếng Nhật",
      en: "I want to dream in Japanese",
    },
  ];
}
