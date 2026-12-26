import type { StonesState } from "@ie307/contracts";
import { useTranslation } from "react-i18next";

export function useMoveText(
  { lastMove, columns }: StonesState,
  myUserId: number,
  partnerName: string,
): string {
  const { t } = useTranslation();
  if (!lastMove) return t("games.stones.move.start");

  const { playerId, turned, guess, timedOut } = lastMove;
  const isMine = playerId === myUserId;
  const name = isMine ? t("social.chat.you") : partnerName;
  if (guess) {
    const { word } = columns[guess.column];
    const { reading, points, isRight } = guess;
    return isRight
      ? t("games.stones.move.right", { name, word, reading, points })
      : t("games.stones.move.wrong", {
          name,
          word,
          reading,
          points,
          other: isMine ? partnerName : t("games.stones.you"),
        });
  }
  if (turned) {
    const { kanji, reading } = columns[turned.column].stones[turned.stone];
    return t(
      timedOut ? "games.stones.move.timedOut" : "games.stones.move.turned",
      { name, kanji, reading },
    );
  }
  return t(
    timedOut ? "games.stones.move.timedOutLast" : "games.stones.move.passed",
    { name },
  );
}
