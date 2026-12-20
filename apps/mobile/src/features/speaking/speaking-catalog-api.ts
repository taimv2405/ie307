import {
  speakingGroupsSchema,
  speakingPhrasesSchema,
  speakingTopicsSchema,
} from "@ie307/contracts";

import { apiGet } from "@/lib/api";

export function getSpeakingGroups(signal?: AbortSignal) {
  return apiGet("/speaking/groups", speakingGroupsSchema, signal);
}

export function getSpeakingTopics(groupId: string, signal?: AbortSignal) {
  return apiGet(
    `/speaking/groups/${encodeURIComponent(groupId)}/topics`,
    speakingTopicsSchema,
    signal,
  );
}

export function getSpeakingPhrases(topicId: string, signal?: AbortSignal) {
  return apiGet(
    `/speaking/topics/${encodeURIComponent(topicId)}/phrases`,
    speakingPhrasesSchema,
    signal,
  );
}
