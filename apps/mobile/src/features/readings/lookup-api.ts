import {
  activityPhraseSchema,
  readTextResponseSchema,
  type SaveReadingWordRequest,
  type WordLookupRequest,
  wordLookupSchema,
} from "@ie307/contracts";

import { authorizedRequest } from "@/lib/auth/authorized-request";

function post(body: object): RequestInit {
  return {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}

export function fetchWords(sentenceId: number, signal?: AbortSignal) {
  return authorizedRequest(
    `/sentences/${sentenceId}/words`,
    readTextResponseSchema,
    { signal },
  );
}

export function postLookup(
  sentenceId: number,
  body: WordLookupRequest,
  signal?: AbortSignal,
) {
  return authorizedRequest(
    `/sentences/${sentenceId}/lookup`,
    wordLookupSchema,
    { ...post(body), signal },
  );
}

export function postPhrase(sentenceId: number, body: SaveReadingWordRequest) {
  return authorizedRequest(
    `/sentences/${sentenceId}/phrases`,
    activityPhraseSchema,
    post(body),
  );
}
