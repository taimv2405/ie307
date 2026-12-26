import { z } from "zod";
import { shownLookSchema } from "./look.js";

export const REPORT_REASONS = [
  "harassment",
  "sexual",
  "spam",
  "impersonation",
  "underage",
  "other",
] as const;
export const reportReasonSchema = z.enum(REPORT_REASONS);
export type ReportReason = z.infer<typeof reportReasonSchema>;

export const MAX_REPORT_NOTE = 500;

export const reportRequestSchema = z.object({
  reason: reportReasonSchema,
  note: z.string().trim().max(MAX_REPORT_NOTE).optional(),
  /** The chat it is about, when it was reported from one. */
  roomId: z.uuid().optional(),
});
export type ReportRequest = z.infer<typeof reportRequestSchema>;

export const blockedLearnerSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1),
  avatarUrl: z.string().nullable(),
  look: shownLookSchema,
  blockedAt: z.iso.datetime(),
});
export type BlockedLearner = z.infer<typeof blockedLearnerSchema>;

export const blockedLearnersResponseSchema = z.object({
  /** Only who the learner blocked. Who blocked them is never told. */
  blocked: z.array(blockedLearnerSchema),
});
export type BlockedLearnersResponse = z.infer<
  typeof blockedLearnersResponseSchema
>;

export const deleteAccountRequestSchema = z.object({
  /** Accounts that only use Google have none. */
  password: z.string().max(200).optional(),
});
export type DeleteAccountRequest = z.infer<typeof deleteAccountRequestSchema>;

export const FEEDBACK_KINDS = ["idea", "bug"] as const;
export const MAX_FEEDBACK_LENGTH = 1_000;

export const feedbackRequestSchema = z.object({
  kind: z.enum(FEEDBACK_KINDS),
  text: z.string().trim().min(5).max(MAX_FEEDBACK_LENGTH),
  appVersion: z.string().trim().min(1).max(40),
  platform: z.enum(["android", "ios", "web"]),
});
export type FeedbackRequest = z.infer<typeof feedbackRequestSchema>;
export type FeedbackKind = FeedbackRequest["kind"];
