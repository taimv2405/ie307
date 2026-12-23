import { useDueCards, useLearningCards, useReadingCount } from "@/lib/learning";

export type CollectStats = {
  dueCount: number;
  totalCards: number;
  readingCount: number;
};

export function useCollectStats(): CollectStats {
  return {
    dueCount: useDueCards().length,
    totalCards: useLearningCards().length,
    readingCount: useReadingCount(),
  };
}
