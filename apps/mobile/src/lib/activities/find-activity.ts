import { ACTIVITY_IDS, type ActivityId } from "./types";

// Written without accents, like the text they are compared with. Words that
// turn ambiguous that way ("đồ án" and "đồ ăn") are left out, and so are those
// that fit many activities ("đi làm tóc", "hát karaoke với bạn bè").
const KEYWORDS: Record<ActivityId, string[]> = {
  coffee: ["ca phe", "cafe", "cf", "tra sua", "coffee", "bubble tea"],
  movie: ["xem phim", "phim", "rap chieu", "movie", "cinema", "film"],
  drinks: [
    "di nhau",
    "nhau",
    "uong bia",
    "ruou",
    "bar",
    "pub",
    "beer",
    "drinks",
  ],
  eatOut: [
    "di an",
    "an sang",
    "an trua",
    "an toi",
    "nha hang",
    "quan an",
    "an lau",
    "an nuong",
    "restaurant",
    "lunch",
    "dinner",
    "eat out",
  ],
  groceries: ["sieu thi", "di cho", "tap hoa", "supermarket", "groceries"],
  hangout: ["gap ban", "di choi voi ban", "tu tap", "hang out", "meet friends"],
  teamwork: [
    "hop nhom",
    "di hop",
    "hoc nhom",
    "thuyet trinh",
    "meeting",
    "group work",
  ],
  travel: [
    "du lich",
    "di xa",
    "san bay",
    "may bay",
    "di tau",
    "ve que",
    "travel",
    "trip",
    "airport",
  ],
  gym: ["gym", "tap ta", "chay bo", "the thao", "yoga", "workout", "running"],
  gaming: ["choi game", "game", "lien quan", "gaming", "video games"],
};

function normalize(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * Matches free text like "tối nay đi nhậu" to a ready-made activity. The
 * longest keyword wins, so "xem phim với bạn bè" is a movie, not a hangout.
 */
export function findActivity(text: string): ActivityId | null {
  const padded = ` ${normalize(text)} `;
  let best: { id: ActivityId; length: number } | null = null;

  for (const id of ACTIVITY_IDS) {
    for (const keyword of KEYWORDS[id]) {
      if (
        padded.includes(` ${keyword} `) &&
        keyword.length > (best?.length ?? 0)
      ) {
        best = { id, length: keyword.length };
      }
    }
  }

  return best?.id ?? null;
}
