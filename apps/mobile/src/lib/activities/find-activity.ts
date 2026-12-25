import { ACTIVITY_IDS, type ActivityId } from "./types";

// Words that fit many activities ("đi làm tóc", "hát karaoke với bạn bè") are
// left out.
const KEYWORDS: Record<ActivityId, string[]> = {
  coffee: ["cà phê", "cafe", "cf", "trà sữa", "coffee", "bubble tea"],
  movie: ["xem phim", "phim", "rạp chiếu", "movie", "cinema", "film"],
  drinks: [
    "đi nhậu",
    "nhậu",
    "uống bia",
    "rượu",
    "bar",
    "pub",
    "beer",
    "drinks",
  ],
  eatOut: [
    "đi ăn",
    "ăn sáng",
    "ăn trưa",
    "ăn tối",
    "nhà hàng",
    "quán ăn",
    "ăn lẩu",
    "ăn nướng",
    "restaurant",
    "lunch",
    "dinner",
    "eat out",
  ],
  groceries: [
    "siêu thị",
    "đi chợ",
    "tạp hóa",
    "tạp hoá",
    "supermarket",
    "groceries",
  ],
  hangout: [
    "gặp bạn",
    "đi chơi với bạn",
    "tụ tập",
    "hang out",
    "meet friends",
    "meeting friends",
  ],
  teamwork: [
    "họp nhóm",
    "đi họp",
    "học nhóm",
    "thuyết trình",
    "meeting",
    "group work",
  ],
  travel: [
    "du lịch",
    "đi xa",
    "sân bay",
    "máy bay",
    "đi tàu",
    "về quê",
    "travel",
    "trip",
    "airport",
  ],
  gym: ["gym", "tập tạ", "chạy bộ", "thể thao", "yoga", "workout", "running"],
  gaming: ["chơi game", "game", "liên quân", "gaming", "video games"],
};

const NEEDS_ACCENTS = "nhậu";
const NOT_HALF_ACCENTED = ["đi nhậu", "đi chợ"];

const LOOKALIKES = [
  "nhà hàng xóm",
  "họp lớp",
  "họp phụ huynh",
  "quay phim",
  "running late",
  "bar exam",
];

function normalize(text: string) {
  return text
    .toLowerCase()
    .normalize("NFC")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function removeAccents(text: string) {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
}

function removeLookalikes(padded: string) {
  return LOOKALIKES.flatMap((phrase) => [phrase, removeAccents(phrase)]).reduce(
    (text, phrase) => text.replaceAll(` ${phrase} `, " | "),
    padded,
  );
}

/**
 * Matches free text like "tối nay đi nhậu" to a ready-made activity. The
 * longest keyword wins, so "xem phim với bạn bè" is a movie, not a hangout.
 */
export function findActivity(text: string): ActivityId | null {
  const padded = removeLookalikes(` ${normalize(text)} `);
  let best: { id: ActivityId; length: number } | null = null;

  const typed = padded.trim().split(" ");

  function isMentioned(keyword: string) {
    if (padded.includes(` ${keyword} `)) {
      return true;
    }
    if (keyword === NEEDS_ACCENTS) {
      return false;
    }
    if (NOT_HALF_ACCENTED.includes(keyword)) {
      return padded.includes(` ${removeAccents(keyword)} `);
    }
    const words = keyword.split(" ");
    return typed.some((_, start) =>
      words.every((word, index) =>
        [word, removeAccents(word)].includes(typed[start + index]),
      ),
    );
  }

  for (const id of ACTIVITY_IDS) {
    for (const keyword of KEYWORDS[id]) {
      if (isMentioned(keyword) && keyword.length > (best?.length ?? 0)) {
        best = { id, length: keyword.length };
      }
    }
  }

  return best?.id ?? null;
}
