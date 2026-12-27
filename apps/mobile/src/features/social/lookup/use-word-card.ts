import type { DictionaryWord, TextSpan } from "@ie307/contracts";
import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { showErrorToast } from "@/components/toast";
import { toAppLanguage } from "@/lib/i18n";
import { useLearningCards } from "@/lib/learning";
import { useSaveWord, useUnsaveWord } from "@/lib/today";

import { createWordPhrase } from "./lookup-api";

/** The review card a word of a message has, or can get. */
export function useWordCard(
  word: DictionaryWord,
  message: { text: string; span: TextSpan },
) {
  const { t, i18n } = useTranslation();
  const card = useLearningCards().find(({ id }) => id === word.phraseId);
  const saveWord = useSaveWord();
  const unsaveWord = useUnsaveWord();

  const save = useMutation({
    networkMode: "always",
    mutationFn: () =>
      createWordPhrase({
        phraseId: word.phraseId,
        headword: word.headword,
        meaningIn: toAppLanguage(i18n.resolvedLanguage),
        ...message,
      }),
    onSuccess: saveWord,
    onError: () => showErrorToast(t("social.lookup.saveFailed")),
  });

  return {
    isSaved: card !== undefined,
    isSaving: save.isPending,
    /** A card that was reviewed is worth more than a tap. */
    canUnsave: card?.status === "new",
    save: () => save.mutate(),
    unsave: () => unsaveWord(word.phraseId),
  };
}
