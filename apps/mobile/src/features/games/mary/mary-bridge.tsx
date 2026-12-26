import { useQuery } from "@tanstack/react-query";
import { router, usePathname } from "expo-router";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { AppState } from "react-native";

import { useAuthUser, useCanEnterApp } from "@/lib/auth";
import { loadMaryGames, useMyMaryGames } from "@/lib/mary/mary-games";
import { describeCall } from "@/lib/mary/mary-news";
import { isSilenced } from "@/lib/mary/mary-settings";
import {
  getRinging,
  getStage,
  pickUp,
  putOff,
  useMaryCalls,
} from "@/lib/mary/mary-stage";
import { useNotificationSettings } from "@/lib/notifications/notification-store";
import { showSystemNotification } from "@/lib/notifications/system-notifications";
import { useIsMicrophoneUsed } from "@/lib/voice/microphone";

import { IncomingCall } from "./incoming-call";

const BUSY_STAGES = ["listening", "behind", "searching", "reveal"];

export function MaryBridge() {
  const canEnterApp = useCanEnterApp();
  const userId = useAuthUser()?.id;
  useQuery({
    queryKey: ["maryGames", userId],
    queryFn: loadMaryGames,
    enabled: canEnterApp && userId !== undefined,
    refetchOnMount: "always",
  });
  return canEnterApp ? <Calls /> : null;
}

function Calls() {
  const { t } = useTranslation();
  const entries = useMyMaryGames();
  const { pickedUp, putOff: postponed } = useMaryCalls();
  const isMicrophoneUsed = useIsMicrophoneUsed();
  const isEnabled = useNotificationSettings((s) => s.isEnabled);
  const pathname = usePathname();

  const waiting = entries
    .map((entry) => ({ entry, call: getRinging(entry.game) }))
    .find(
      ({ call }) => call && !pickedUp.has(call.key) && !postponed.has(call.key),
    );
  const opened = entries.find(
    ({ game }) => pathname === `/mary/${game.roomId}`,
  );
  const isBusy =
    isMicrophoneUsed ||
    (!!opened && BUSY_STAGES.includes(getStage(opened.game, pickedUp)));
  const call = isBusy ? null : (waiting?.call ?? null);
  const game = waiting?.entry.game;
  const callKey = call?.key ?? null;

  const ringingRef = useRef(waiting);
  useEffect(() => {
    ringingRef.current = callKey ? waiting : undefined;
  });
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      const ringing = ringingRef.current;
      if (state !== "background" || !ringing || !isEnabled) return;
      void showSystemNotification(describeCall(ringing.entry.game, t));
    });
    return () => subscription.remove();
  }, [isEnabled, t]);

  if (!call || !game || !waiting) return null;
  return (
    <IncomingCall
      key={call.key}
      game={game}
      endsAt={waiting.entry.endsAt ?? waiting.entry.lookEndsAt}
      isQuiet={isSilenced(game.pace)}
      onAnswer={() => {
        pickUp(call.key);
        if (pathname !== `/mary/${game.roomId}`) {
          router.push({
            pathname: "/mary/[roomId]",
            params: { roomId: game.roomId },
          });
        }
      }}
      onLater={() => putOff(call.key)}
    />
  );
}
