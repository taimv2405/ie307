import type { NotificationKind, PushTokenRequest } from "@ie307/contracts";
import { Injectable, Logger } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import type { Database } from "../db/relations.js";
import { pushTokens } from "../db/schema.js";

const EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";
const TIMEOUT_MS = 10_000;

export type PushLanguage = PushTokenRequest["language"];

export type PushContent = {
  kind: NotificationKind;
  title: string;
  /** Written in the language that the phone is set to. */
  body: Record<PushLanguage, string>;
  /** What opens when it is tapped. */
  data: { roomId: string } | { screen: "friends" | "climb" };
};

const ticketsSchema = z.object({
  data: z.array(
    z.object({
      status: z.string(),
      message: z.string().optional(),
      details: z.object({ error: z.string().optional() }).optional(),
    }),
  ),
});

@Injectable()
export class PushService {
  private readonly logger = new Logger(PushService.name);

  constructor(@InjectDrizzle() private readonly db: Database) {}

  /** A phone belongs to whoever signed in on it last. */
  async register(userId: number, { token, language, muted }: PushTokenRequest) {
    await this.db
      .insert(pushTokens)
      .values({ token, userId, language, muted })
      .onConflictDoUpdate({
        target: pushTokens.token,
        set: { userId, language, muted },
      });
    return { ok: true };
  }

  async unregister(userId: number, token: string) {
    await this.db
      .delete(pushTokens)
      .where(and(eq(pushTokens.token, token), eq(pushTokens.userId, userId)));
    return { ok: true };
  }

  /** Never throws, as a chat must go on when a notification fails. */
  async send(userId: number, { kind, title, body, data }: PushContent) {
    try {
      const phones = (
        await this.db
          .select()
          .from(pushTokens)
          .where(eq(pushTokens.userId, userId))
      ).filter(({ muted }) => !muted.includes(kind));
      if (phones.length === 0) return;

      const response = await fetch(EXPO_PUSH_URL, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(
          phones.map(({ token, language }) => ({
            to: token,
            title,
            body: body[language],
            data,
            channelId: "messages",
            sound: "default",
            priority: "high",
          })),
        ),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!response.ok) {
        throw new Error(`The push service answered ${response.status}`);
      }

      const tickets = ticketsSchema.parse(await response.json()).data;
      const gone = phones
        .filter(
          (_, i) => tickets.at(i)?.details?.error === "DeviceNotRegistered",
        )
        .map(({ token }) => token);
      if (gone.length > 0) {
        await this.db.delete(pushTokens).where(inArray(pushTokens.token, gone));
      }
      const problem = tickets.find(
        ({ status, details }) =>
          status === "error" && details?.error !== "DeviceNotRegistered",
      );
      if (problem) {
        this.logger.warn(`A notification was refused: ${problem.message}`);
      }
    } catch (error) {
      this.logger.warn(`Could not send a notification: ${String(error)}`);
    }
  }
}
