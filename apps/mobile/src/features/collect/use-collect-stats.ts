export type CollectStats = {
  dueCount: number;
  totalCards: number;
  readingCount: number;
};

const MOCK_COLLECT_STATS: CollectStats = {
  dueCount: 12,
  totalCards: 148,
  readingCount: 7,
};

export function useCollectStats(): CollectStats {
  return MOCK_COLLECT_STATS;
}
