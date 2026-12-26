import type { DeleteAccountRequest } from "@ie307/contracts";
import { z } from "zod";

import { dropPushToken } from "@/lib/notifications/push-token";

import { authorizedRequest } from "./authorized-request";
import { useAuthStore } from "./index";
import { forgetSavedData } from "./per-account";

const okSchema = z.object({ ok: z.boolean() });

/** Deletes the signed-in account for good, here and on the server. */
export async function deleteAccount(password?: string) {
  const { user, actions } = useAuthStore.getState();
  if (!user) return;
  await authorizedRequest("/account/delete", okSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password } satisfies DeleteAccountRequest),
  });
  dropPushToken();
  actions.signOut(user.id);
  actions.forgetAccount(user.id);
  forgetSavedData(user.id);
}
