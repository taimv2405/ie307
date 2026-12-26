import type { JlptLevel } from "@ie307/contracts";

export const STUDY_CATEGORIES = ["kanji", "vocab", "grammar"] as const;
export type StudyCategory = (typeof STUDY_CATEGORIES)[number];

export type KanjiItem = {
  id: string;
  level: JlptLevel;
  character: string;
  hanViet: string;
  onyomi: string;
  kunyomi: string;
  meaningVi: string;
  meaningEn: string;
  examples: {
    word: string;
    reading: string;
    meaningVi: string;
    meaningEn: string;
  }[];
};

export type VocabItem = {
  id: string;
  level: JlptLevel;
  word: string;
  reading: string;
  partOfSpeechVi: string;
  partOfSpeechEn: string;
  meaningVi: string;
  meaningEn: string;
  exampleJp: string;
  exampleVi: string;
  exampleEn: string;
};

export type GrammarItem = {
  id: string;
  level: JlptLevel;
  pattern: string;
  formation: string;
  meaningVi: string;
  meaningEn: string;
  noteVi: string;
  noteEn: string;
  exampleJp: string;
  exampleVi: string;
  exampleEn: string;
};

export type StudyItem = KanjiItem | VocabItem | GrammarItem;

export type LevelStudyPack = {
  level: JlptLevel;
  kanji: KanjiItem[];
  vocab: VocabItem[];
  grammar: GrammarItem[];
};
