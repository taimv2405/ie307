/** How the ready-made phrases are written down, "[...]" marks the phrase. */
export type ActivityPhraseRow = [
  text: string,
  pronunciation: string | null,
  meaning: string,
  usage: string,
  grammarPattern: string,
  markedExample: string,
  exampleTranslation: string,
];
