import type { PushContent } from "../notifications/push.service.js";
import { isLooking, type MaryMatch, type MarySide } from "./mary-match.js";

export type MaryMoment = Pick<MaryMatch, "status" | "phase" | "round">;

type AlertKind = "turn" | "call" | "behind" | "over";

export function getAlerts(
  before: MaryMoment,
  match: MaryMatch,
): { side: MarySide; kind: AlertKind }[] {
  if (match.status === "finished" && before.status !== "finished") {
    return match.sides.map((side) => ({ side, kind: "over" }));
  }
  if (
    match.status !== "playing" ||
    (match.phase === before.phase && match.round === before.round)
  ) {
    return [];
  }
  if (match.phase === "answering") {
    return match.sides.map((side) => ({ side, kind: "call" }));
  }
  if (match.phase === "looking") {
    return match.sides
      .filter((side) => isLooking(match, side))
      .map((side) => ({ side, kind: "behind" }));
  }
  return match.phase === "placing" &&
    (match.pace === "slow" || match.round === 1)
    ? match.sides.map((side) => ({ side, kind: "turn" }))
    : [];
}

const CALLERS = { ghost: "メリー", cat: "タマ" } as const;
const BEHIND = {
  ghost: "今、あなたの後ろにいるの。",
  cat: "今、後ろにいるにゃ。",
} as const;

export function toAlertContent(
  kind: AlertKind,
  { haunting }: MarySide,
  partnerName: string,
  roomId: string,
): PushContent {
  switch (kind) {
    case "call":
      return {
        title: CALLERS[haunting],
        body: { en: "Is calling you…", vi: "Đang gọi cho bạn…" },
        roomId,
        mary: "call",
      };
    case "behind":
      return {
        title: CALLERS[haunting],
        body: { en: BEHIND[haunting], vi: BEHIND[haunting] },
        roomId,
        mary: "call",
      };
    case "turn":
      return {
        title: partnerName,
        body: {
          en: "Mary is calling: choose where you call from",
          vi: "Mary đang tới: chọn chỗ để gọi điện nhé",
        },
        roomId,
        mary: "news",
      };
    case "over":
      return {
        title: partnerName,
        body: {
          en: "Mary is calling: the game is over",
          vi: "Mary đang tới: ván chơi đã kết thúc",
        },
        roomId,
        mary: "news",
      };
  }
}
