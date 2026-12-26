import {
  COUNTRIES,
  JLPT_LEVELS,
  type JlptLevel,
  type MatchCondition,
  type MatchFilters,
  type MatchPlace,
} from "@ie307/contracts";
import { useTranslation } from "react-i18next";

import { toAppLanguage } from "@/lib/i18n";

/** Levels in a row become a range: "N5–N3". They are saved in order. */
export function formatLevels(levels: readonly JlptLevel[]) {
  const [first] = levels;
  const last = levels.at(-1);
  if (!first || !last) return "";
  const span = JLPT_LEVELS.indexOf(last) - JLPT_LEVELS.indexOf(first) + 1;
  return levels.length > 2 && span === levels.length
    ? `${first}–${last}`
    : levels.join(", ");
}

export function useFilterLabels() {
  const { t, i18n } = useTranslation();

  function getPlace(place: MatchPlace) {
    switch (place) {
      case "anywhere":
      case "country":
      case "city":
      case "japan":
        return t(`social.match.filters.place.${place}`);
      default:
        return COUNTRIES[place][toAppLanguage(i18n.resolvedLanguage)];
    }
  }

  /** What the learner asked for, in as few words as possible. */
  function getValue(filters: MatchFilters, condition: MatchCondition): string {
    switch (condition) {
      case "levels":
        return filters.levels.length > 0
          ? formatLevels(filters.levels)
          : t("social.match.filters.levels.any");
      case "place":
        return getPlace(filters.place);
      case "goal":
        return t(`social.match.filters.goal.${filters.goal}`);
      case "interests": {
        const [first, ...rest] = filters.interests;
        if (!first) return t("social.match.filters.interests.any");
        const name = t(`interests.${first}`);
        return rest.length > 0 ? `${name} +${rest.length}` : name;
      }
    }
  }

  return {
    getName: (condition: MatchCondition) =>
      t(`social.match.filters.${condition}.name`),
    getPlace,
    getValue,
  };
}
