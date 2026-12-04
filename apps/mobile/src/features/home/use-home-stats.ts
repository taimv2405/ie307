export type HomeStats = {
  dueCount: number;
  totalCards: number;
};

const MOCK_HOME_STATS: HomeStats = { dueCount: 12, totalCards: 148 };

export function useHomeStats(): HomeStats {
  return MOCK_HOME_STATS;
}
