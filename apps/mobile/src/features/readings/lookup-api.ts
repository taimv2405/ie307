import { type WordLookupRequest, wordLookupSchema } from "@ie307/contracts";

import { authorizedRequest } from "@/lib/auth/authorized-request";

export function postLookup(
  sentenceId: number,
  body: WordLookupRequest,
  signal?: AbortSignal,
) {
  return authorizedRequest(
    `/sentences/${sentenceId}/lookup`,
    wordLookupSchema,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal,
    },
  );
}
