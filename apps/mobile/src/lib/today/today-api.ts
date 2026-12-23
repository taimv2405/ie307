import {
  activityPhrasesSchema,
  type CreateActivityRequest,
  createdActivitySchema,
  type LearningLanguage,
  todayStateSchema,
  type TodaySyncRequest,
} from "@ie307/contracts";
import type { z } from "zod";

import { ApiError } from "@/lib/api";
import { authorizedFetch } from "@/lib/auth/auth-api";

async function request<T extends z.ZodType>(
  path: string,
  schema: T,
  init?: RequestInit,
): Promise<z.output<T>> {
  const response = await authorizedFetch(path, init);
  if (!response.ok) {
    throw new ApiError(
      response.status,
      `${init?.method ?? "GET"} ${path} failed with ${response.status}`,
    );
  }
  return schema.parse(await response.json());
}

export function fetchPhrases(language: LearningLanguage) {
  return request(`/today/phrases?language=${language}`, activityPhrasesSchema);
}

/** Has phrases written for what the learner typed, which takes seconds. */
export function postActivity(body: CreateActivityRequest) {
  return request("/today/activities", createdActivitySchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function postSync(body: TodaySyncRequest) {
  return request("/today/sync", todayStateSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}
