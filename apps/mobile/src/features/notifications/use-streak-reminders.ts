import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";

import { useNotificationSettings } from "@/lib/notifications/notification-store";
import { scheduleReminders } from "@/lib/notifications/system-notifications";
import { fetchChatRooms } from "@/lib/social/social-api";

import { planStreakReminders } from "./plan-streak-reminders";

const MAX_NAMES = 3;

/** Reminds the learner in the evening, before a streak ends. */
export function useStreakReminders(canNotify: boolean) {
  const { t } = useTranslation();
  const isMuted = useNotificationSettings((s) => s.muted.includes("streaks"));
  // Never loads them itself, it only looks at what the chats have loaded.
  const rooms = useQuery({
    queryKey: ["socialRooms"],
    queryFn: fetchChatRooms,
    enabled: false,
  }).data?.rooms;
  const isWanted = canNotify && !isMuted;

  useEffect(() => {
    if (!isWanted) {
      void scheduleReminders([]);
      return;
    }
    if (!rooms) return;

    const reminders = planStreakReminders(rooms, new Date());
    void scheduleReminders(
      reminders.map(({ at, rooms: waiting }) => {
        const [{ id: roomId, partner, streak }] = waiting;
        if (waiting.length === 1) {
          return {
            at,
            title: t("notifications.streak.title", {
              count: streak.days,
              name: partner.name,
            }),
            body: t("notifications.streak.body"),
            target: { roomId },
          };
        }
        const names = waiting
          .slice(0, MAX_NAMES)
          .map((room) => room.partner.name);
        return {
          at,
          title: t("notifications.streak.many", { count: waiting.length }),
          body: t("notifications.streak.manyBody", { names: names.join(", ") }),
          target: { screen: "friends" as const },
        };
      }),
    );
  }, [isWanted, rooms, t]);
}
