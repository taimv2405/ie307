import type { SocialWsEvent } from "@ie307/contracts";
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
import { getOpenRoomId, useOpenRoomId } from "@/lib/notifications/open-room";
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

function openChat(roomId: string) {
  router.push({ pathname: "/chat/[roomId]", params: { roomId } });
}

/** Tells the learner about messages and invitations from other chats. */
export function NotificationBridge() {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const userId = useAuthUser()?.id;
  const myUserId = Number(userId ?? -1);
  const canEnterApp = useCanEnterApp();
  const isEnabled = useNotificationSettings((s) => s.isEnabled);
  const permission = useNotificationPermission((s) => s.permission);
  const language = toAppLanguage(i18n.resolvedLanguage);
  const openRoomId = useOpenRoomId();

  const [banner, setBanner] = useState<
    (AppNotification & { key: string }) | null
  >(null);
  const [tapped, setTapped] = useState<{ roomId: string } | null>(null);
  const openedRef = useRef<typeof tapped>(null);

  useEffect(() => {
    void refreshNotificationPermission();
    // It can be changed in the settings of the phone in the meantime.
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void refreshNotificationPermission();
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => onNotificationOpened((roomId) => setTapped({ roomId })), []);

  // The app may still have to ask who is using it.
  useEffect(() => {
    if (!canEnterApp || !tapped || openedRef.current === tapped) return;
    openedRef.current = tapped;
    if (getOpenRoomId() !== tapped.roomId) openChat(tapped.roomId);
  }, [canEnterApp, tapped]);

  const wantsPush =
    canEnterApp &&
    userId !== undefined &&
    isEnabled &&
    permission === "granted";
  useEffect(() => {
    if (!wantsPush) return;
    void registerPushToken(language);
  }, [language, userId, wantsPush]);
  useEffect(() => {
    if (!isEnabled) void forgetPushToken();
  }, [isEnabled]);

  useEffect(() => {
    if (!canEnterApp || !isEnabled) return;

    function describe(event: SocialWsEvent): AppNotification | null {
      if (event.type === "message" && event.message.senderId !== myUserId) {
        return {
          title: event.message.senderName,
          body: previewMessage(event.message, t),
          roomId: event.roomId,
        };
      }
      if (
        event.type === "game" &&
        event.game.status === "invited" &&
        event.game.invitedById !== myUserId
      ) {
        const partner = findPartner(queryClient, event.roomId);
        return {
          title: partner?.name ?? t("games.title"),
          body: t(`notifications.invite.${event.game.kind}`),
          roomId: event.roomId,
        };
      }
      return null;
    }

    let count = 0;
    return subscribeSocialEvents((event) => {
      const notification = describe(event);
      if (!notification) return;
      if (AppState.currentState === "active") {
        if (getOpenRoomId() === notification.roomId) return;
        count += 1;
        setBanner({ ...notification, key: `${notification.roomId}-${count}` });
      } else if (!hasPushToken()) {
        // Otherwise the server has already sent one.
        void showSystemNotification(notification);
      }
    });
  }, [canEnterApp, isEnabled, myUserId, queryClient, t]);

  if (!banner || !canEnterApp || banner.roomId === openRoomId) {
    return null;
  }
  return (
    <NotificationBanner
      key={banner.key}
      title={banner.title}
      body={banner.body}
      partner={findPartner(queryClient, banner.roomId)}
      onPress={() => {
        setBanner(null);
        openChat(banner.roomId);
      }}
      onClose={() => setBanner(null)}
    />
  );
}
