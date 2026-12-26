import { z } from "zod";

/** What opens when a notification is tapped; the server sends the same. */
export const notificationTargetSchema = z.union([
  z.object({ roomId: z.string().min(1) }),
  z.object({ screen: z.enum(["friends", "climb"]) }),
]);
export type NotificationTarget = z.infer<typeof notificationTargetSchema>;

/** Newer notifications replace older ones about the same thing. */
export function toTargetKey(target: NotificationTarget): string {
  return "roomId" in target ? target.roomId : target.screen;
}
