import type { NotificationKind } from "@ie307/contracts";
import { z } from "zod";

import { authorizedRequest } from "@/lib/auth/authorized-request";
import { logger } from "@/lib/logger";

import { getPushToken } from "./system-notifications";

const SIGN_OUT_TIMEOUT_MS = 3_000;
const okSchema = z.object({ ok: z.boolean() });

let registered: string | null = null;

/** Lets the server notify this phone about the chats of the current account. */
export async function registerPushToken(
  language: "en" | "vi",
  muted: readonly NotificationKind[],
) {
  try {
    const token = await getPushToken();
    if (!token) return;
    await authorizedRequest("/notifications/push-tokens", okSchema, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, language, muted }),
    });
    registered = token;
  } catch (error) {
    logger.error("could not register for push notifications", error);
  }
}

/** Has to run before signing out, as the server asks who is calling. */
export async function forgetPushToken() {
  const token = registered;
  if (!token) return;
  registered = null;
  const path = `/notifications/push-tokens/${encodeURIComponent(token)}`;
  await Promise.race([
    authorizedRequest(path, okSchema, { method: "DELETE" }).catch(
      (error: unknown) => {
        logger.error("could not unregister push notifications", error);
      },
    ),
    // Signing out must also work without a connection.
    new Promise((resolve) => {
      setTimeout(resolve, SIGN_OUT_TIMEOUT_MS);
    }),
  ]);
}

/** For when the server has already forgotten it, along with the account. */
export function dropPushToken() {
  registered = null;
}

export function hasPushToken() {
  return registered !== null;
}
