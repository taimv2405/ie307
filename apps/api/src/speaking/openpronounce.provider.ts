import { speakingAssessmentSchema } from "@ie307/contracts";
import {
  BadGatewayException,
  GatewayTimeoutException,
  Injectable,
  ServiceUnavailableException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { z } from "zod";
import { decideAssessment } from "./reliability-decision.js";
import type {
  AssessmentProvider,
  SpeakingAudio,
} from "./assessment.provider.js";

const responseSchema = z.object({
  reliable: z.boolean(),
  reasons: z.array(z.string()),
  transcribe: z.string(),
  audio_quality: z.object({ issues: z.array(z.string()) }).optional(),
  scores: z
    .object({
      total: z.number(),
      accuracy: z.number(),
      fluency: z.number(),
      prosodic: z.number(),
    })
    .nullable(),
  differences: z.object({
    words: z
      .array(
        z.object({
          position: z.number(),
          word: z.string(),
          mispronounced: z.boolean(),
          missing: z.boolean().optional(),
          missing_confidence: z.number().min(0).max(1).nullish(),
          start: z.number().nullish(),
          end: z.number().nullish(),
          phones: z.array(
            z.object({
              expected: z.string().trim(),
              heard: z.string().trim(),
              confidence: z.number().nullish(),
            }),
          ),
        }),
      )
      .default([]),
  }),
});

export function normalizeAssessment(input: unknown, referenceText?: string) {
  const data = responseSchema.parse(input);
  const reliable = data.reliable && data.scores !== null;
  const decision =
    referenceText === undefined
      ? undefined
      : decideAssessment(referenceText, {
          reliable,
          reasons: data.reasons,
          transcript: data.transcribe,
          audioIssues: data.audio_quality?.issues,
          words: data.differences.words,
        });
  const allowScores = decision?.allowScores ?? reliable;
  return speakingAssessmentSchema.parse({
    provider: "openpronounce",
    reliable,
    reasons: data.reasons,
    transcript: data.transcribe,
    assessmentMode: decision?.mode,
    content: decision?.content,
    missingWords: decision?.missingWords,
    scores:
      allowScores && data.scores
        ? {
            overall: data.scores.total,
            accuracy: data.scores.accuracy,
            fluency: data.scores.fluency,
            prosody: data.scores.prosodic,
          }
        : null,
    words: allowScores
      ? data.differences.words.map((word) => ({
          position: word.position,
          word: word.word,
          mispronounced: word.mispronounced,
          start: word.start ?? null,
          end: word.end ?? null,
          phonemes: word.phones,
        }))
      : [],
  });
}

@Injectable()
export class OpenPronounceProvider implements AssessmentProvider {
  constructor(private readonly config: ConfigService) {}

  async assess(audio: SpeakingAudio, referenceText: string) {
    const base =
      this.config.get<string>("OPENPRONOUNCE_URL") ?? "http://127.0.0.1:8000";
    const timeout = Number(
      this.config.get<string>("OPENPRONOUNCE_TIMEOUT_MS") ?? "60000",
    );
    const signal = AbortSignal.timeout(timeout);
    const form = new FormData();
    form.append(
      "file",
      new Blob([Uint8Array.from(audio.buffer)], { type: audio.mimetype }),
      audio.originalname,
    );
    form.append("expected_text", referenceText);
    form.append("lang", "en");
    try {
      const response = await fetch(new URL("/pronunciation", base), {
        method: "POST",
        body: form,
        signal,
      });
      if (response.status === 504) {
        throw new GatewayTimeoutException("Speaking assessment timed out");
      }
      if (response.status === 503) {
        throw new ServiceUnavailableException(
          "Speaking assessment busy or unavailable",
        );
      }
      if (!response.ok) {
        throw new Error("Inference request failed");
      }
      return normalizeAssessment(await response.json(), referenceText);
    } catch (error) {
      if (
        error instanceof GatewayTimeoutException ||
        error instanceof ServiceUnavailableException
      ) {
        throw error;
      }
      if (signal.aborted) {
        throw new GatewayTimeoutException("Speaking assessment timed out");
      }
      throw new BadGatewayException("Speaking assessment unavailable");
    }
  }
}
