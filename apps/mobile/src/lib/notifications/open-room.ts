import { useFocusEffect } from "expo-router";
import { useCallback } from "react";
import { create } from "zustand";

type OnScreen = { roomId: string | null; isMatchOpen: boolean };

const useStore = create<OnScreen>(() => ({ roomId: null, isMatchOpen: false }));

/** The chat on screen, which needs no notifications of its own. */
export function getOpenRoomId() {
  return useStore.getState().roomId;
}

export function useOpenRoomId() {
  return useStore((s) => s.roomId);
}

/** The Match screen shows a new match itself, and opens the chat. */
export function isMatchScreenOpen() {
  return useStore.getState().isMatchOpen;
}

export function useOpenMatchScreen() {
  useFocusEffect(
    useCallback(() => {
      useStore.setState({ isMatchOpen: true });
      return () => useStore.setState({ isMatchOpen: false });
    }, []),
  );
}

/** Marks a screen as part of a chat while it is in front. */
export function useOpenRoom(roomId: string) {
  useFocusEffect(
    useCallback(() => {
      useStore.setState({ roomId });
      return () => {
        if (getOpenRoomId() === roomId) useStore.setState({ roomId: null });
      };
    }, [roomId]),
  );
}
