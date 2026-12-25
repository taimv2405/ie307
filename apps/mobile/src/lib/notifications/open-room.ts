import { useFocusEffect } from "expo-router";
import { useCallback } from "react";
import { create } from "zustand";

const useStore = create<{ roomId: string | null }>(() => ({ roomId: null }));

/** The chat on screen, which needs no notifications of its own. */
export function getOpenRoomId() {
  return useStore.getState().roomId;
}

export function useOpenRoomId() {
  return useStore((s) => s.roomId);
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
