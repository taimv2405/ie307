import type {
  ShadowedWord,
  ShadowingResult,
  ShadowingSample,
  SpokenWord,
} from "@ie307/contracts";
import { Injectable } from "@nestjs/common";
import { AzureSpeechClient } from "./azure-speech.client.js";
import { locateWords } from "./locate-words.js";
import { CLEAR_SCORE, scoreSentence, toRelativeScore } from "./score.js";

const MAX_SAMPLES = 200;

type AssessedSample = {
  audio: string;
  words: (SpokenWord & { accuracy: number })[];
};

@Injectable()
export class ShadowingService {
  private readonly samples = new Map<string, Promise<AssessedSample>>();

  constructor(private readonly speech: AzureSpeechClient) {}

  async getSample(text: string): Promise<ShadowingSample> {
    const { audio, words } = await this.loadSample(text);
    return {
      audio,
      words: words.map(({ start, end, fromMs, toMs }) => ({
        start,
        end,
        fromMs,
        toMs,
      })),
    };
  }

  async assess(text: string, recording: Buffer): Promise<ShadowingResult> {
    const [sample, assessed] = await Promise.all([
      this.loadSample(text),
      this.speech.assess(recording, text),
    ]);
    const located = locateWords(text, assessed.words);
    if (located.every(({ missed }) => missed)) {
      return { scores: null, words: [] };
    }

    const words = located.map(
      ({ start, end, fromMs, toMs, accuracy, missed }): ShadowedWord => {
        if (missed) {
          return { start, end, result: "missed", score: 0, heardAt: null };
        }
        const baseline = sample.words.find(
          (word) => word.start === start && word.end === end,
        );
        // Azure scores some words of its own voice below 50, so its score alone
        // would blame the learner for them.
        const score = toRelativeScore(accuracy, baseline?.accuracy);
        return {
          start,
          end,
          result: score < CLEAR_SCORE ? "again" : "clear",
          score,
          heardAt: { fromMs, toMs },
        };
      },
    );
    return { scores: scoreSentence(words, assessed.fluency), words };
  }

  private loadSample(text: string): Promise<AssessedSample> {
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

  private async createSample(text: string): Promise<AssessedSample> {
    const wav = await this.speech.synthesize(text);
    const assessed = await this.speech.assess(wav, text);
    const words = locateWords(text, assessed.words);
    return {
      audio: wav.toString("base64"),
      words: words.filter(({ missed }) => !missed),
    };
  }
}
