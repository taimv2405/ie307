import {
  type ChatRoomDetailResponse,
  type SocialWsEvent,
  socialWsEventSchema,
} from "@ie307/contracts";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { create } from "zustand";

import { API_URL } from "@/lib/api";
import { useAuthSessionMeta, useIsAuthenticated } from "@/lib/auth";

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

export function sendSocialTyping(roomId: string, isTyping: boolean) {
  if (!activeSocket || activeSocket.readyState !== WebSocket.OPEN) return;
  try {
    activeSocket.send(JSON.stringify({ type: "typing", roomId, isTyping }));
  } catch {
    // ignore
  }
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
    return () => {
      disconnectSocket();
    };
  }, []);

  return null;
}
