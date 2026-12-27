import type { ActivityPhrase, DictionaryWord } from "@ie307/contracts";
import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { showErrorToast } from "@/components/toast";
import { useLearningCards } from "@/lib/learning";
import { useSaveWord, useUnsaveWord } from "@/lib/today";

/** The review card a word has, or can get. */
export function useWordCard(
  word: DictionaryWord,
  create: () => Promise<ActivityPhrase>,
) {
  const { t } = useTranslation();
  const card = useLearningCards().find(({ id }) => id === word.phraseId);
  const saveWord = useSaveWord();
  const unsaveWord = useUnsaveWord();

  const save = useMutation({
    networkMode: "always",
    mutationFn: create,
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
