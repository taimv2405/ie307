import type { Reading, Sentence, WordLookup } from "@ie307/contracts";

import { useLearningCards } from "@/lib/learning";
import { useSaveWord, useUnsaveWord } from "@/lib/today";

function isSameWord(a: string, b: string) {
  return a.toLowerCase() === b.toLowerCase();
}

export function useSavedWord(
  reading: Reading,
  sentence: Sentence | undefined,
  lookup: WordLookup | undefined,
) {
  const cards = useLearningCards();
  const saveWord = useSaveWord();
  const unsaveWord = useUnsaveWord();
  const card = lookup && cards.find(({ id }) => id === lookup.phraseId);
  const similar =
    lookup &&
    cards.find(
      ({ id, headword }) =>
        id !== lookup.phraseId && isSameWord(headword, lookup.headword),
    );

  return {
    isSaved: card !== undefined,
    canUnsave: card?.status === "new",
    similarMeaning: similar?.translation,
    save: () => {
      if (!sentence || !lookup || lookup.meaning === null) {
        return;
      }
      saveWord({
        id: lookup.phraseId,
        activityId: null,
        readingTitle: reading.title,
        text: lookup.headword,
        pronunciation: lookup.pronunciation,
        meaning: lookup.meaning,
        usage: null,
        grammarPattern: null,
        example: {
          text: sentence.text,
          translation: lookup.translation,
          spans: lookup.spans,
        },
      });
    },
    unsave: () => {
      if (lookup) {
        unsaveWord(lookup.phraseId);
      }
    },
  };
}
