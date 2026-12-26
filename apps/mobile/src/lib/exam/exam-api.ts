import {
  type CreateExamAttemptRequest,
  examAttemptRecordSchema,
  examAttemptsResponseSchema,
  examPaperQuestionsResponseSchema,
  examPapersResponseSchema,
  examQuestionsResponseSchema,
  type JlptLevel,
  type JlptSection,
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

export function fetchExamPapers(level: JlptLevel) {
  return request(`/exam/papers?level=${level}`, examPapersResponseSchema);
}

export function fetchExamPaperQuestions(paperId: string) {
  return request(
    `/exam/papers/${encodeURIComponent(paperId)}/questions`,
    examPaperQuestionsResponseSchema,
  );
}

export function fetchExamQuestions(params: {
  level: JlptLevel;
  section?: JlptSection;
  ids?: string[];
  limit?: number;
}) {
  const query = new URLSearchParams({ level: params.level });
  if (params.section) query.set("section", params.section);
  if (params.ids && params.ids.length > 0) {
    query.set("ids", params.ids.join(","));
  }
  if (params.limit) query.set("limit", String(params.limit));

  return request(
    `/exam/questions?${query.toString()}`,
    examQuestionsResponseSchema,
  );
}

export function fetchExamAttempts(level?: JlptLevel) {
  const suffix = level ? `?level=${level}` : "";
  return request(`/exam/attempts${suffix}`, examAttemptsResponseSchema);
}

export function postExamAttempt(body: CreateExamAttemptRequest) {
  return request("/exam/attempts", examAttemptRecordSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}
