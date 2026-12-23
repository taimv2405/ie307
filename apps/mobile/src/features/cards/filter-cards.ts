import type { CardStatus, LearningCard } from "@/lib/learning/types";

export type CardFilter = "all" | CardStatus;

export function filterCards(
  cards: LearningCard[],
  filter: CardFilter,
  query: string,
) {
  const needle = query.trim().toLowerCase();

  return cards.filter(
    (card) =>
      (filter === "all" || card.status === filter) &&
      [card.headword, card.pronunciation, card.translation].some((value) =>
        value?.toLowerCase().includes(needle),
      ),
  );
}
