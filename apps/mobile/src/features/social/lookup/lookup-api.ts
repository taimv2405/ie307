import {
  activityPhraseSchema,
  readTextResponseSchema,
  type SaveDictionaryWordRequest,
} from "@ie307/contracts";

import { authorizedRequest } from "@/lib/auth/authorized-request";

function post(body: object): RequestInit {
  return {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}

/** Splits a text into words and looks each of them up. */
export function readText(text: string, signal?: AbortSignal) {
  return authorizedRequest("/dictionary/read", readTextResponseSchema, {
    ...post({ text }),
    signal,
  });
}

export function createWordPhrase(body: SaveDictionaryWordRequest) {
  return authorizedRequest(
    "/dictionary/phrases",
    activityPhraseSchema,
    post(body),
  );
}
