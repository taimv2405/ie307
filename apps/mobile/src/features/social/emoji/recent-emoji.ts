import { z } from "zod";

import { createPersistedStore } from "@/lib/persisted-store";

const MAX_RECENT = 24;

const recentEmojiSchema = z.object({ recent: z.array(z.string()) });

const useRecentEmojiStore = createPersistedStore({
  name: "chat-recent-emoji",
  version: 1,
  schema: recentEmojiSchema,
  initialState: { recent: ["😊", "😂", "❤️", "👍", "🙏", "🎉", "🌸", "💪"] },
  actions: (set, get) => ({
    remember(emoji: string) {
      set({
        recent: [emoji, ...get().recent.filter((item) => item !== emoji)].slice(
          0,
          MAX_RECENT,
        ),
      });
    },
  }),
});

export function useRecentEmoji() {
  return useRecentEmojiStore((state) => state.recent);
}

export function rememberEmoji(emoji: string) {
  useRecentEmojiStore.getState().actions.remember(emoji);
}
