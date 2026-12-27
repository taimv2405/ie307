import {
  type ChatPartner,
  getStation,
  type NotificationKind,
  type SocialWsEvent,
} from "@ie307/contracts";
import { useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { AppState } from "react-native";

import { useAuthUser, useCanEnterApp } from "@/lib/auth";
import { toAppLanguage } from "@/lib/i18n";
import {
  refreshNotificationPermission,
  useNotificationPermission,
  useNotificationSettings,
} from "@/lib/notifications/notification-store";
import {
  type NotificationTarget,
  toTargetKey,
} from "@/lib/notifications/notification-target";
import {
  getOpenRoomId,
  isMatchScreenOpen,
  useOpenRoomId,
} from "@/lib/notifications/open-room";
import {
  forgetPushToken,
  hasPushToken,
  registerPushToken,
} from "@/lib/notifications/push-token";
import {
  type AppNotification,
  onNotificationOpened,
  showSystemNotification,
} from "@/lib/notifications/system-notifications";
import { previewMessage } from "@/lib/social/preview-message";
import { subscribeSocialEvents } from "@/lib/social/social-ws";

import { findPartner } from "./find-partner";
import { NotificationBanner } from "./notification-banner";
import { useStreakReminders } from "./use-streak-reminders";

function open(target: NotificationTarget) {
  if ("roomId" in target) {
    const { roomId } = target;
    router.push({ pathname: "/chat/[roomId]", params: { roomId } });
  } else if (target.screen === "climb") {
    // "/" is also the sign-in screen, which is closed to a learner.
    router.dismissTo("/(tabs)");
  } else {
    router.push("/chats");
  }
}

/** Whether it is about the chat that is on screen. */
function isAbout(target: NotificationTarget, roomId: string | null) {
  return "roomId" in target && target.roomId === roomId;
}

type News = AppNotification & {
  kind: NotificationKind;
  partner?: ChatPartner;
};

/** Tells the learner about other chats, invitations and friend requests. */
export function NotificationBridge() {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const userId = useAuthUser()?.id;
  const myUserId = Number(userId ?? -1);
  const canEnterApp = useCanEnterApp();
  const isEnabled = useNotificationSettings((s) => s.isEnabled);
  const muted = useNotificationSettings((s) => s.muted);
  const permission = useNotificationPermission((s) => s.permission);
  const language = toAppLanguage(i18n.resolvedLanguage);
  const openRoomId = useOpenRoomId();

  const [banner, setBanner] = useState<(News & { key: string }) | null>(null);
  const [tapped, setTapped] = useState<{ target: NotificationTarget } | null>(
    null,
  );
  const openedRef = useRef<typeof tapped>(null);

  useEffect(() => {
    void refreshNotificationPermission();
    // It can be changed in the settings of the phone in the meantime.
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void refreshNotificationPermission();
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => onNotificationOpened((target) => setTapped({ target })), []);

  // The app may still have to ask who is using it.
  useEffect(() => {
    if (!canEnterApp || !tapped || openedRef.current === tapped) return;
    openedRef.current = tapped;
    if (!isAbout(tapped.target, getOpenRoomId())) open(tapped.target);
  }, [canEnterApp, tapped]);

  const wantsPush =
    canEnterApp &&
    userId !== undefined &&
    isEnabled &&
    permission === "granted";
  useStreakReminders(wantsPush);
  useEffect(() => {
    if (!wantsPush) return;
    void registerPushToken(language, muted);
  }, [language, muted, userId, wantsPush]);
  useEffect(() => {
    if (!isEnabled) void forgetPushToken();
  }, [isEnabled]);

  useEffect(() => {
    if (!canEnterApp || !isEnabled) return;

    function describe(event: SocialWsEvent): News | null {
      if (event.type === "message" && event.message.senderId !== myUserId) {
        return {
          kind: "messages",
          title: event.message.senderName,
          body: previewMessage(event.message, t),
          target: { roomId: event.roomId },
          partner: findPartner(queryClient, event.roomId),
        };
      }
      if (event.type === "matched") {
        const { id, partner } = event.room;
        return {
          kind: "messages",
          title: partner.name,
          body: t("notifications.matched"),
          target: { roomId: id },
          partner,
        };
      }
      if (
        event.type === "game" &&
        event.game.status === "invited" &&
        event.game.invitedById !== myUserId
      ) {
        const partner = findPartner(queryClient, event.roomId);
        return {
          kind: "games",
          title: partner?.name ?? t("games.title"),
          body: t(`notifications.invite.${event.game.kind}`),
          target: { roomId: event.roomId },
          partner,
        };
      }
      if (
        event.type === "friend" &&
        (event.friendship === "received" || event.friendship === "friends")
      ) {
        return {
          kind: "friends",
          title: event.partner.name,
          body: t(`notifications.friend.${event.friendship}`),
          target: { screen: "friends" },
          partner: event.partner,
        };
      }
      if (event.type === "overtaken") {
        const { partner, spot, isNextFloor, knowsFloor } = event;
        return {
          kind: "climb",
          title: partner.name,
          body: !isNextFloor
            ? t("climb.news.overtaken", {
                station: getStation(spot.floor, spot.points),
              })
            : knowsFloor
              ? t("climb.news.nextFloor", {
                  floor: t(`climb.floors.${spot.floor}`),
                })
              : t("climb.news.deeper"),
          target: { screen: "climb" },
          partner,
        };
      }
      if (event.type === "bridge") {
        return {
          kind: "climb",
          title: event.partner.name,
          body: t("climb.news.bridge"),
          target: { screen: "climb" },
          partner: event.partner,
        };
      }
      return null;
    }

    let count = 0;
    return subscribeSocialEvents((event) => {
      const news = describe(event);
      if (!news || muted.includes(news.kind)) return;
      if (AppState.currentState === "active") {
        if (isAbout(news.target, getOpenRoomId())) return;
        if (event.type === "matched" && isMatchScreenOpen()) return;
        count += 1;
        setBanner({ ...news, key: `${toTargetKey(news.target)}-${count}` });
      } else if (!hasPushToken()) {
        // Otherwise the server has already sent one.
        const { title, body, target } = news;
        void showSystemNotification({ title, body, target });
      }
    });
  }, [canEnterApp, isEnabled, muted, myUserId, queryClient, t]);

  if (!banner || !canEnterApp || isAbout(banner.target, openRoomId)) {
    return null;
  }
  return (
    <NotificationBanner
      key={banner.key}
      title={banner.title}
      body={banner.body}
      partner={banner.partner}
      onPress={() => {
        setBanner(null);
        open(banner.target);
      }}
      onClose={() => setBanner(null)}
    />
  );
}
