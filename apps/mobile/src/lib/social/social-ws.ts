import {
  type ChatRoomDetailResponse,
  type SocialWsEvent,
  socialWsEventSchema,
} from "@ie307/contracts";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { AppState } from "react-native";
import { create } from "zustand";

import { API_URL } from "@/lib/api";
import { useAuthSessionMeta, useIsAuthenticated } from "@/lib/auth";
import { putGame } from "@/lib/games/room-games";
import { putMary } from "@/lib/mary/mary-games";

type EventListener = (event: SocialWsEvent) => void;

type SocialPresenceStore = {
  connected: boolean;
  onlineCount: number;
  setConnected: (connected: boolean) => void;
  setOnlineCount: (onlineCount: number) => void;
};

export const useSocialPresenceStore = create<SocialPresenceStore>((set) => ({
  connected: false,
  onlineCount: 0,
  setConnected: (connected) => set({ connected }),
  setOnlineCount: (onlineCount) => set({ onlineCount }),
}));

const listeners = new Set<EventListener>();
let activeSocket: WebSocket | null = null;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
let currentToken: string | null = null;

function buildWsUrl(token: string): string {
  const base = API_URL.replace(/^http/i, "ws").replace(/\/+$/, "");
  return `${base}/ws/social?token=${encodeURIComponent(token)}`;
}

function clearReconnect() {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
}

function disconnectSocket() {
  clearReconnect();
  currentToken = null;
  if (activeSocket) {
    try {
      activeSocket.onclose = null;
      activeSocket.onerror = null;
      activeSocket.onmessage = null;
      activeSocket.onopen = null;
      activeSocket.close();
    } catch {
      // ignore
    }
    activeSocket = null;
  }
  useSocialPresenceStore.getState().setConnected(false);
}

function connectSocket(token: string) {
  if (typeof WebSocket === "undefined") return;
  if (
    activeSocket &&
    currentToken === token &&
    (activeSocket.readyState === WebSocket.OPEN ||
      activeSocket.readyState === WebSocket.CONNECTING)
  ) {
    return;
  }

  disconnectSocket();
  currentToken = token;

  try {
    const ws = new WebSocket(buildWsUrl(token));
    activeSocket = ws;

    ws.onopen = () => {
      useSocialPresenceStore.getState().setConnected(true);
      sendVisibility();
    };

    ws.onmessage = (evt) => {
      try {
        const raw = typeof evt.data === "string" ? evt.data : "";
        if (!raw) return;
        const parsed = socialWsEventSchema.safeParse(JSON.parse(raw));
        if (!parsed.success) return;

        const event = parsed.data;
        if (event.type === "connected" || event.type === "presence") {
          useSocialPresenceStore.getState().setOnlineCount(event.onlineCount);
        }
        for (const listener of listeners) {
          listener(event);
        }
      } catch {
        // ignore malformed frames
      }
    };

    ws.onerror = () => {
      // onclose handles reconnect
    };

    ws.onclose = () => {
      useSocialPresenceStore.getState().setConnected(false);
      if (activeSocket === ws) {
        activeSocket = null;
      }
      if (currentToken) {
        clearReconnect();
        const tokenToRetry = currentToken;
        reconnectTimer = setTimeout(() => {
          if (currentToken === tokenToRetry) {
            connectSocket(tokenToRetry);
          }
        }, 3000);
      }
    };
  } catch {
    useSocialPresenceStore.getState().setConnected(false);
  }
}

export function subscribeSocialEvents(listener: EventListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function send(message: object) {
  if (!activeSocket || activeSocket.readyState !== WebSocket.OPEN) return;
  try {
    activeSocket.send(JSON.stringify(message));
  } catch {
    // ignore
  }
}

export function sendSocialTyping(roomId: string, isTyping: boolean) {
  send({ type: "typing", roomId, isTyping });
}

/** The server notifies the phone while the app is in the background. */
function sendVisibility() {
  send({
    type: "visibility",
    isVisible: AppState.currentState !== "background",
  });
}

/** Keeps the realtime WebSocket alive while signed in and syncs query caches. */
export function SocialRealtimeBridge() {
  const isAuthenticated = useIsAuthenticated();
  const { accessToken } = useAuthSessionMeta();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!isAuthenticated || !accessToken) {
      disconnectSocket();
      return;
    }

    connectSocket(accessToken);

    const unsubscribe = subscribeSocialEvents((event) => {
      if (event.type === "matched") {
        void queryClient.invalidateQueries({ queryKey: ["socialRooms"] });
        void queryClient.invalidateQueries({ queryKey: ["socialMatch"] });
        return;
      }
      if (event.type === "message") {
        queryClient.setQueryData<ChatRoomDetailResponse>(
          ["socialRoom", event.roomId],
          (prev) => {
            if (!prev) return prev;
            if (prev.messages.some((m) => m.id === event.message.id)) {
              return prev;
            }
            return {
              ...prev,
              messages: [...prev.messages, event.message],
            };
          },
        );
        void queryClient.invalidateQueries({ queryKey: ["socialRooms"] });
        return;
      }
      if (event.type === "game") {
        putGame(queryClient, event.game);
        return;
      }
      if (event.type === "mary") {
        putMary(event.game);
        if (event.game.status === "finished") {
          void queryClient.invalidateQueries({
            queryKey: ["roomGames", event.roomId],
          });
        }
        return;
      }
      if (event.type === "connected") {
        // Moves made while the connection was down did not arrive.
        void queryClient.invalidateQueries({ queryKey: ["roomGames"] });
        void queryClient.invalidateQueries({ queryKey: ["roomMary"] });
        void queryClient.invalidateQueries({ queryKey: ["maryGames"] });
        return;
      }
      if (event.type === "reaction") {
        queryClient.setQueryData<ChatRoomDetailResponse>(
          ["socialRoom", event.roomId],
          (prev) =>
            prev && {
              ...prev,
              messages: prev.messages.map((message) =>
                message.id === event.messageId
                  ? { ...message, reactions: event.reactions }
                  : message,
              ),
            },
        );
        return;
      }
      if (event.type === "read") {
        queryClient.setQueryData<ChatRoomDetailResponse>(
          ["socialRoom", event.roomId],
          (prev) =>
            prev && event.userId === prev.room.partner.id
              ? {
                  ...prev,
                  room: { ...prev.room, partnerReadMessageId: event.messageId },
                }
              : prev,
        );
        void queryClient.invalidateQueries({ queryKey: ["socialRooms"] });
        return;
      }
      if (event.type === "topicUpdated") {
        queryClient.setQueryData<ChatRoomDetailResponse>(
          ["socialRoom", event.roomId],
          (prev) =>
            prev
              ? {
                  ...prev,
                  room: {
                    ...prev.room,
                    topicPromptJp: event.topicPromptJp,
                    topicPromptVi: event.topicPromptVi,
                    topicPromptEn: event.topicPromptEn,
                  },
                }
              : prev,
        );
        void queryClient.invalidateQueries({ queryKey: ["socialRooms"] });
        return;
      }
      if (event.type === "roomClosed") {
        void queryClient.invalidateQueries({
          queryKey: ["socialRoom", event.roomId],
        });
        void queryClient.invalidateQueries({ queryKey: ["socialRooms"] });
        return;
      }
      if (event.type === "presence") {
        void queryClient.invalidateQueries({ queryKey: ["socialLeaderboard"] });
        void queryClient.invalidateQueries({ queryKey: ["socialRooms"] });
      }
    });

    return () => {
      unsubscribe();
    };
  }, [accessToken, isAuthenticated, queryClient]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", sendVisibility);
    return () => {
      subscription.remove();
      disconnectSocket();
    };
  }, []);

  return null;
}
