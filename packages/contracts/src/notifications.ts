import { z } from "zod";

/** What a learner can turn off on its own. */
export const NOTIFICATION_KINDS = [
  "messages",
  "streaks",
  "games",
  "friends",
  "climb",
] as const;
export const notificationKindSchema = z.enum(NOTIFICATION_KINDS);
export type NotificationKind = z.infer<typeof notificationKindSchema>;

export const pushTokenRequestSchema = z.object({
  token: z.string().regex(/^Expo(nent)?PushToken\[[^\]]+\]$/),
  /** Notifications are written on the server. */
  language: z.enum(["en", "vi"]),
  /** Older versions of the app do not send this. */
  muted: z.array(notificationKindSchema).default([]),
});
export type PushTokenRequest = z.infer<typeof pushTokenRequestSchema>;
