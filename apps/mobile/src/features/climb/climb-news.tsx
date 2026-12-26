import { CLIMB_WORDS, getStation, type SocialWsEvent } from "@ie307/contracts";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";

import { showInfoToast } from "@/components/toast";
import { useCanEnterApp } from "@/lib/auth";
import { refreshClimb } from "@/lib/climb/use-climb";
import { toAppLanguage } from "@/lib/i18n";
import { subscribeSocialEvents } from "@/lib/social/social-ws";

type EarnedEvent = Extract<SocialWsEvent, { type: "climb" }>;

/** Tells the learner about their points wherever they are in the app. */
export function ClimbNews() {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const canEnterApp = useCanEnterApp();
  const isVi = toAppLanguage(i18n.resolvedLanguage) === "vi";

  useEffect(() => {
    if (!canEnterApp) return;

    function describe({
      spot,
      source,
      isNewStation,
      wordStations,
    }: EarnedEvent) {
      const word = CLIMB_WORDS[spot.floor]?.[(wordStations.at(-1) ?? 0) - 1];
      if (word) {
        return t("climb.news.word", {
          text: word.text,
          reading: word.reading,
          meaning: isVi ? word.vi : word.en,
        });
      }
      return isNewStation
        ? t("climb.news.station", {
            floor: t(`climb.floors.${spot.floor}`),
            station: getStation(spot.floor, spot.points),
          })
        : t(`climb.news.source.${source}`);
    }

    return subscribeSocialEvents((event) => {
      if (event.type === "overtaken" || event.type === "bridge") {
        void refreshClimb(queryClient);
      }
      if (event.type !== "climb") return;
      void refreshClimb(queryClient);
      if (event.wordStations.length > 0) {
        // The words are cards now.
        void queryClient.invalidateQueries({ queryKey: ["today"] });
      }
      showInfoToast(
        t("climb.news.earned", { count: event.earned }),
        describe(event),
      );
    });
  }, [canEnterApp, isVi, queryClient, t]);

  return null;
}
