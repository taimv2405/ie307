import type { AppLanguage } from "@/lib/i18n";

import type { StudyItem } from "./data";

/** What the item is in Japanese, and how it is read when that needs saying. */
export function getItemText(item: StudyItem): {
  title: string;
  reading: string | null;
} {
  if ("character" in item) {
    return { title: item.character, reading: item.hanViet };
  }
  return "word" in item
    ? { title: item.word, reading: item.reading }
    : { title: item.pattern, reading: null };
}

export function getItemMeaning(item: StudyItem, language: AppLanguage) {
  return language === "vi" ? item.meaningVi : item.meaningEn;
}
