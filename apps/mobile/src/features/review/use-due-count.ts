const MAX_BADGE_COUNT = 99;

export function useDueCount() {
  return 0;
}

export function formatDueBadge(count: number) {
  if (count <= 0) {
    return undefined;
  }
  return count > MAX_BADGE_COUNT ? `${MAX_BADGE_COUNT}+` : String(count);
}
