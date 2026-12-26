import { type FuriganaPiece, toHiragana } from "@ie307/contracts";

const KANJI = "々〆ヶ\\u3400-\\u4dbf\\u4e00-\\u9fff";
const HAS_KANJI = new RegExp(`[${KANJI}]`);
const KANJI_OR_KANA = new RegExp(`[${KANJI}]+|[^${KANJI}]+`, "g");
const LEADING_KANA = new RegExp(`^[^${KANJI}]*`);

export const hasKanji = (text: string) => HAS_KANJI.test(text);

/** 取り替える, とりかえる gives 取(と) り 替(か) える. */
export function addFurigana(text: string, reading: string): FuriganaPiece[] {
  if (!hasKanji(text)) return [{ text, reading: null }];
  const parts = text.match(KANJI_OR_KANA) ?? [];
  const pattern = parts
    .map((part) => (hasKanji(part) ? "(.+)" : toHiragana(part)))
    .join("");
  const found = new RegExp(`^${pattern}$`).exec(toHiragana(reading));
  if (!found) return [{ text, reading }];

  let group = 0;
  return parts.map((part) => ({
    text: part,
    reading: hasKanji(part) ? found[(group += 1)] : null,
  }));
}

/** 来る is the one verb whose kanji changes its sound. */
function readKuru(ending: string): string {
  if (/^(な|ら|さ|よう|い$|ず|ぬ)/.test(ending)) return "こ";
  return /^(る|れ)/.test(ending) ? "く" : "き";
}

/**
 * Furigana for a word as it stands in a text. Only the kana at its end can
 * differ from the dictionary form.
 */
export function addFuriganaToForm(
  surface: string,
  dictionaryForm: string,
  reading: string,
): FuriganaPiece[] {
  if (!hasKanji(surface)) return [{ text: surface, reading: null }];
  if (surface === dictionaryForm) return addFurigana(surface, reading);
  if (dictionaryForm === "来る") {
    const ending = surface.slice(1);
    const kanji = { text: "来", reading: readKuru(ending) };
    return ending ? [kanji, { text: ending, reading: null }] : [kanji];
  }

  const pieces: FuriganaPiece[] = [];
  let rest = surface;
  for (const piece of addFurigana(dictionaryForm, reading)) {
    if (piece.reading === null) continue;
    if (!rest.startsWith(piece.text)) break;
    const next = rest.slice(piece.text.length);
    const kana = LEADING_KANA.exec(next)?.[0] ?? "";
    pieces.push(piece);
    if (kana) pieces.push({ text: kana, reading: null });
    rest = next.slice(kana.length);
    // 読み方, "the way of reading", is a form of 読む.
    if (rest === "方") pieces.push({ text: rest, reading: "かた" });
    if (!rest || rest === "方") return pieces;
  }
  return [{ text: surface, reading: null }];
}
