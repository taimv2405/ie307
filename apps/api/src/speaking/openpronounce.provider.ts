import { speakingAssessmentSchema } from "@ie307/contracts";
import {
  BadGatewayException,
  GatewayTimeoutException,
  Injectable,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { z } from "zod";
import type {
  AssessmentProvider,
  SpeakingAudio,
} from "./assessment.provider.js";

const responseSchema = z.object({
  reliable: z.boolean(),
  reasons: z.array(z.string()),
  transcribe: z.string(),
  scores: z.object({
    total: z.number(),
    accuracy: z.number(),
    fluency: z.number(),
    prosodic: z.number(),
  }),
  differences: z.object({
    words: z.array(
      z.object({
        position: z.number(),
        word: z.string(),
        mispronounced: z.boolean(),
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
    ),
  }),
});

export function normalizeAssessment(input: unknown) {
  const data = responseSchema.parse(input);
  return speakingAssessmentSchema.parse({
    provider: "openpronounce",
    reliable: data.reliable,
    reasons: data.reasons,
    transcript: data.transcribe,
    scores: data.reliable
      ? {
          overall: data.scores.total,
          accuracy: data.scores.accuracy,
          fluency: data.scores.fluency,
          prosody: data.scores.prosodic,
        }
      : null,
    words: data.reliable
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
      if (!response.ok) {
        throw new Error("Inference request failed");
      }
      return normalizeAssessment(await response.json());
    } catch {
      if (signal.aborted) {
        throw new GatewayTimeoutException("Speaking assessment timed out");
      }
      throw new BadGatewayException("Speaking assessment unavailable");
    }
  }
}
