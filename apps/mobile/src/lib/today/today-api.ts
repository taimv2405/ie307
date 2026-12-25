import {
  activityPhrasesSchema,
  type CreateActivityRequest,
  createdActivitySchema,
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

/** Has phrases written for what the learner typed, which takes seconds. */
export function postActivity(body: CreateActivityRequest) {
  return authorizedRequest("/today/activities", createdActivitySchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function postSync(body: TodaySyncRequest) {
  return authorizedRequest("/today/sync", todayStateSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}
