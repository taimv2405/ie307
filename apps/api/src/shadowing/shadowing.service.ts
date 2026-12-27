import type { ShadowingResult, ShadowingSample } from "@ie307/contracts";
import { Injectable } from "@nestjs/common";
import { AzureSpeechClient } from "./azure-speech.client.js";
import { locateWords } from "./locate-words.js";

const MAX_SAMPLES = 200;

@Injectable()
export class ShadowingService {
  private readonly samples = new Map<string, Promise<ShadowingSample>>();

  constructor(private readonly speech: AzureSpeechClient) {}

  async assess(text: string, recording: Buffer): Promise<ShadowingResult> {
    const { scores, words } = await this.speech.assess(recording, text);
    const located = locateWords(text, words);
    if (located.every(({ result }) => result === "missed")) {
      return { scores: null, words: [] };
    }
    return {
      scores,
      words: located.map(({ start, end, fromMs, toMs, score, result }) => ({
        start,
        end,
        result,
        score,
        heardAt: result === "missed" ? null : { fromMs, toMs },
      })),
    };
  }

  getSample(text: string): Promise<ShadowingSample> {
    const known = this.samples.get(text);
    const sample = known ?? this.createSample(text);
    this.samples.delete(text);
    this.samples.set(text, sample);
    if (known) return known;

    const [oldest] = this.samples.keys();
    if (this.samples.size > MAX_SAMPLES) this.samples.delete(oldest);
    const forget = () => {
      if (this.samples.get(text) === sample) this.samples.delete(text);
    };
    sample.then(({ words }) => {
      if (words.length === 0) forget();
    }, forget);
    return sample;
  }

  private async createSample(text: string): Promise<ShadowingSample> {
    const wav = await this.speech.synthesize(text);
    const { words } = await this.speech.assess(wav, text);
    return {
      audio: wav.toString("base64"),
      words: locateWords(text, words)
        .filter(({ result }) => result !== "missed")
        .map(({ start, end, fromMs, toMs }) => ({ start, end, fromMs, toMs })),
    };
  }
}
