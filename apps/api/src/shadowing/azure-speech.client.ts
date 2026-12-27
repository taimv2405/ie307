import type { ShadowedWordResult, ShadowingScores } from "@ie307/contracts";
import {
  BadGatewayException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { z } from "zod";

const VOICE = "ja-JP-NanamiNeural";
const TIMEOUT_MS = 10_000;
const TICKS_PER_MS = 10_000;

const assessmentSchema = z.object({
  RecognitionStatus: z.string(),
  NBest: z
    .array(
      z.object({
        PronScore: z.number(),
        AccuracyScore: z.number(),
        FluencyScore: z.number(),
        CompletenessScore: z.number(),
        Words: z
          .array(
            z.object({
              Word: z.string(),
              Offset: z.number(),
              Duration: z.number(),
              AccuracyScore: z.number(),
              ErrorType: z.string(),
            }),
          )
          .optional(),
      }),
    )
    .optional(),
});

export type AssessedWord = {
  text: string;
  fromMs: number;
  toMs: number;
  score: number;
  result: ShadowedWordResult;
};

export type Assessment = {
  scores: ShadowingScores | null;
  words: AssessedWord[];
};

const RESULTS: Record<string, ShadowedWordResult> = {
  Omission: "missed",
  Mispronunciation: "again",
};

function escapeXml(text: string) {
  return text.replace(/[<>&"']/g, (char) => `&#${char.charCodeAt(0)};`);
}

@Injectable()
export class AzureSpeechClient {
  private readonly logger = new Logger(AzureSpeechClient.name);

  constructor(private readonly config: ConfigService) {}

  synthesize(text: string): Promise<Buffer> {
    return this.request(
      "tts",
      "/cognitiveservices/v1",
      {
        "Content-Type": "application/ssml+xml",
        "X-Microsoft-OutputFormat": "riff-16khz-16bit-mono-pcm",
      },
      `<speak version="1.0" xml:lang="ja-JP"><voice name="${VOICE}">${escapeXml(text)}</voice></speak>`,
      async (response) => Buffer.from(await response.arrayBuffer()),
    );
  }

  assess(wav: Buffer, text: string): Promise<Assessment> {
    const options = {
      ReferenceText: text,
      GradingSystem: "HundredMark",
      Granularity: "Phoneme",
      Dimension: "Comprehensive",
      EnableMiscue: "True",
    };
    return this.request(
      "stt",
      "/speech/recognition/conversation/cognitiveservices/v1?language=ja-JP&format=detailed",
      {
        Accept: "application/json",
        "Content-Type": "audio/wav; codecs=audio/pcm; samplerate=16000",
        "Pronunciation-Assessment": Buffer.from(
          JSON.stringify(options),
        ).toString("base64"),
      },
      new Uint8Array(wav),
      async (response) => {
        const { RecognitionStatus, NBest } = assessmentSchema.parse(
          await response.json(),
        );
        const best = NBest?.at(0);
        if (RecognitionStatus !== "Success" || !best) {
          return { scores: null, words: [] };
        }
        const words = (best.Words ?? [])
          .filter(({ ErrorType }) => ErrorType !== "Insertion")
          .map((word) => ({
            text: word.Word,
            fromMs: Math.round(word.Offset / TICKS_PER_MS),
            toMs: Math.round((word.Offset + word.Duration) / TICKS_PER_MS),
            score: Math.round(word.AccuracyScore),
            result: RESULTS[word.ErrorType] ?? "clear",
          }));
        const scores = {
          total: Math.round(best.PronScore),
          accuracy: Math.round(best.AccuracyScore),
          fluency: Math.round(best.FluencyScore),
          completeness: Math.round(best.CompletenessScore),
        };
        return { scores, words };
      },
    );
  }

  private async request<T>(
    service: "tts" | "stt",
    path: string,
    headers: Record<string, string>,
    body: string | Uint8Array<ArrayBuffer>,
    read: (response: Response) => Promise<T>,
  ): Promise<T> {
    const key = this.config.get<string>("AZURE_SPEECH_KEY");
    const region = this.config.get<string>("AZURE_SPEECH_REGION");
    if (!key || !region) {
      throw new ServiceUnavailableException("Shadowing is not set up");
    }

    let status: number | undefined;
    try {
      const response = await fetch(
        `https://${region}.${service}.speech.microsoft.com${path}`,
        {
          method: "POST",
          headers: { ...headers, "Ocp-Apim-Subscription-Key": key },
          body,
          signal: AbortSignal.timeout(TIMEOUT_MS),
        },
      );
      status = response.status;
      if (!response.ok) throw new Error("Request refused");
      return await read(response);
    } catch (error) {
      // Only the name: the message for a malformed header contains the key.
      const reason = error instanceof Error ? error.name : "unknown";
      this.logger.warn(
        `Azure ${service} failed: status ${status ?? "none"}, ${reason}`,
      );
      throw new BadGatewayException("The speech service did not answer");
    }
  }
}
