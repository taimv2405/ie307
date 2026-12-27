import {
  activityPhraseSchema,
  type SaveDictionaryWordRequest,
} from "@ie307/contracts";

import { authorizedRequest } from "@/lib/auth/authorized-request";

export function createWordPhrase(body: SaveDictionaryWordRequest) {
  return authorizedRequest("/dictionary/phrases", activityPhraseSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}
