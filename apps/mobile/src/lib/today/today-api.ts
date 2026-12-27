import {
  activityPhrasesSchema,
  type LearningLanguage,
  todayStateSchema,
  type TodaySyncRequest,
} from "@ie307/contracts";

import { authorizedRequest } from "@/lib/auth/authorized-request";

export function fetchPhrases(language: LearningLanguage) {
  return authorizedRequest(
    `/today/phrases?language=${language}`,
    activityPhrasesSchema,
  );
}

export function postSync(body: TodaySyncRequest) {
  return authorizedRequest("/today/sync", todayStateSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}
