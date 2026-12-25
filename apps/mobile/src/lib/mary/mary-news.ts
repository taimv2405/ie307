import { getBehindLine, type MaryState } from "@ie307/contracts";
import type { TFunction } from "i18next";

import type { AppNotification } from "@/lib/notifications/system-notifications";

import { isSilenced } from "./mary-settings";
import { getRinging, getUnseenRecord } from "./mary-stage";

const CALLERS = { ghost: "メリー", cat: "タマ" } as const;

const announced = new Set<string>();

export function describeCall(game: MaryState, t: TFunction): AppNotification {
  const { haunting } = game.me;
  return {
    title: CALLERS[haunting],
    body:
      getRinging(game)?.kind === "behind"
        ? getBehindLine(haunting).text
        : t("mary.news.call"),
    roomId: game.roomId,
    mary: "call",
    isSilent: isSilenced(game.pace),
  };
}

export function takeMaryNews(
  game: MaryState,
  partnerName: string,
  t: TFunction,
): AppNotification | null {
  const { id, round, status, phase, pace, me, invitedById } = game;

  function announce(kind: string, build: () => AppNotification) {
    const key = `${id}:${round}:${kind}`;
    if (announced.has(key)) return null;
    announced.add(key);
    return build();
  }
  const toNews = (body: string): AppNotification => ({
    title: partnerName,
    body,
    roomId: game.roomId,
    mary: "news",
    isSilent: isSilenced(pace),
  });

  if (status === "invited" && invitedById !== me.id) {
    return announce("invited", () => ({
      title: partnerName,
      body: t("mary.news.invited"),
      roomId: game.roomId,
    }));
  }
  const ringing = getRinging(game);
  if (ringing) return announce(ringing.kind, () => describeCall(game, t));
  if (phase === "placing" && me.hand) {
    if (round === 1)
      return announce("turn", () => toNews(t("mary.news.start")));
    if (pace === "slow") {
      const last = getUnseenRecord(game);
      return announce("turn", () =>
        toNews(
          t(last?.isRight ? "mary.news.turnSafe" : "mary.news.turnCloser"),
        ),
      );
    }
  }
  return status === "finished" && !me.hasSeenEnd && pace === "slow"
    ? announce("over", () => toNews(t("mary.news.over")))
    : null;
}
