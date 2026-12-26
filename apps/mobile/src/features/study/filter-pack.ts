import type { LevelStudyPack } from "./data";

/** Keeps the items that contain the query in Japanese or in either meaning. */
export function filterPack(
  pack: LevelStudyPack,
  query: string,
): LevelStudyPack {
  const wanted = query.trim().toLowerCase();
  if (!wanted) {
    return pack;
  }
  const matches = (...texts: string[]) =>
    texts.some((text) => text.toLowerCase().includes(wanted));

  return {
    ...pack,
    kanji: pack.kanji.filter((item) =>
      matches(
        item.character,
        item.hanViet,
        item.onyomi,
        item.kunyomi,
        item.meaningVi,
        item.meaningEn,
      ),
    ),
    vocab: pack.vocab.filter((item) =>
      matches(item.word, item.reading, item.meaningVi, item.meaningEn),
    ),
    grammar: pack.grammar.filter((item) =>
      matches(item.pattern, item.formation, item.meaningVi, item.meaningEn),
    ),
  };
}
