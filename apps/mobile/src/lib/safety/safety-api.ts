import {
  type BlockedLearnersResponse,
  blockedLearnersResponseSchema,
  type FeedbackRequest,
  type ReportRequest,
} from "@ie307/contracts";
import { z } from "zod";

import { authorizedRequest } from "@/lib/auth/authorized-request";

const okSchema = z.object({ ok: z.boolean() });

const post = (body: unknown): RequestInit => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export function fetchBlockedLearners(): Promise<BlockedLearnersResponse> {
  return authorizedRequest("/social/blocks", blockedLearnersResponseSchema);
}

export function blockLearner(userId: number): Promise<BlockedLearnersResponse> {
  return authorizedRequest(
    `/social/blocks/${userId}`,
    blockedLearnersResponseSchema,
    { method: "PUT" },
  );
}

export function unblockLearner(
  userId: number,
): Promise<BlockedLearnersResponse> {
  return authorizedRequest(
    `/social/blocks/${userId}`,
    blockedLearnersResponseSchema,
    { method: "DELETE" },
  );
}

export function reportLearner(userId: number, report: ReportRequest) {
  return authorizedRequest(
    `/social/users/${userId}/reports`,
    okSchema,
    post(report),
  );
}

export function sendFeedback(feedback: FeedbackRequest) {
  return authorizedRequest("/feedback", okSchema, post(feedback));
}
