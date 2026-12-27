import {
  BadGatewayException,
  Logger,
  ServiceUnavailableException,
} from "@nestjs/common";
import type { ConfigService } from "@nestjs/config";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AzureSpeechClient } from "./azure-speech.client.js";
import { ShadowingService } from "./shadowing.service.js";

const TEXT = "京都に、止まりますか。";
const KEY = "secret-key";
const SAMPLE_WAV = Buffer.from("sample");
const LEARNER_WAV = Buffer.from("learner");
const SAMPLE_SCORES = { 京都: 94, に: 79, 止まり: 50, ます: 94, か: 94 };

function assessment(scores: Record<string, number | null>) {
  const Words = Object.entries(scores).map(([Word, score], i) => ({
    Word,
    Offset: score === null ? 0 : i * 5_000_000,
    Duration: score === null ? 0 : 4_000_000,
    AccuracyScore: score ?? 0,
    ErrorType: score === null ? "Omission" : "None",
  }));
  return {
    RecognitionStatus: "Success",
    NBest: [{ FluencyScore: 90, Words }],
  };
}

const fetchMock = vi.fn<typeof fetch>();
let learnerAnswer: unknown;

function createService(env: Record<string, string | undefined>) {
  const config = {
    get: (name: string) => env[name],
  } as unknown as ConfigService;
  return new ShadowingService(new AzureSpeechClient(config));
}

const createReadyService = () =>
  createService({ AZURE_SPEECH_KEY: KEY, AZURE_SPEECH_REGION: "eastasia" });

const isSynthesis = (url: unknown) => String(url).includes(".tts.");
const synthesisCount = () =>
  fetchMock.mock.calls.filter(([url]) => isSynthesis(url)).length;

beforeEach(() => {
  learnerAnswer = assessment(SAMPLE_SCORES);
  fetchMock.mockReset().mockImplementation(async (url, init) => {
    if (isSynthesis(url)) return new Response(new Uint8Array(SAMPLE_WAV));
    const isSample = SAMPLE_WAV.equals(init?.body as Uint8Array);
    return Response.json(isSample ? assessment(SAMPLE_SCORES) : learnerAnswer);
  });
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("sample", () => {
  it("returns the voice, and the place and time of each word", async () => {
    const sample = await createReadyService().getSample(TEXT);
    expect(sample.audio).toBe(SAMPLE_WAV.toString("base64"));
    expect(sample.words).toHaveLength(5);
    expect(sample.words[2]).toEqual({
      start: 4,
      end: 7,
      fromMs: 1000,
      toMs: 1400,
    });
  });

  it("escapes the text", async () => {
    await createReadyService().getSample("<A&B>");
    expect(fetchMock.mock.calls[0][1]?.body).toContain(">&#60;A&#38;B&#62;<");
  });

  it("makes the same text once", async () => {
    const service = createReadyService();
    await Promise.all([service.getSample(TEXT), service.getSample(TEXT)]);
    await service.getSample(TEXT);
    expect(synthesisCount()).toBe(1);
  });

  it("forgets the text that was not used for the longest time", async () => {
    const service = createReadyService();
    const texts = Array.from({ length: 200 }, (_, i) => `${TEXT}${i}`);
    for (const text of texts) await service.getSample(text);
    await service.getSample(texts[0]);
    await service.getSample(TEXT);
    expect(synthesisCount()).toBe(201);
    await service.getSample(texts[0]);
    expect(synthesisCount()).toBe(201);
    await service.getSample(texts[1]);
    expect(synthesisCount()).toBe(202);
  });

  it("logs a failure without the key and tries again next time", async () => {
    const warn = vi.spyOn(Logger.prototype, "warn").mockReturnValue();
    const service = createReadyService();
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 429 }));
    await expect(service.getSample(TEXT)).rejects.toThrow(BadGatewayException);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("429"));

    fetchMock.mockRejectedValueOnce(new TypeError(`Invalid header ${KEY}`));
    await expect(service.getSample(TEXT)).rejects.toThrow(BadGatewayException);
    expect(JSON.stringify(warn.mock.calls)).not.toContain(KEY);

    expect((await service.getSample(TEXT)).words).toHaveLength(5);
  });

  it.each([{ AZURE_SPEECH_KEY: KEY }, { AZURE_SPEECH_REGION: "eastasia" }])(
    "is unavailable with only %o",
    async (env) => {
      await expect(createService(env).getSample(TEXT)).rejects.toThrow(
        ServiceUnavailableException,
      );
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );
});

describe("assess", () => {
  const assess = async () =>
    (await createReadyService().assess(TEXT, LEARNER_WAV)).words;

  it("compares each word with the sample", async () => {
    learnerAnswer = assessment({
      京都: 72,
      に: 55,
      止まり: 40,
      ます: 69,
      か: 94,
    });
    expect((await assess()).map((word) => [word.result, word.score])).toEqual([
      ["clear", 77],
      ["again", 70],
      ["clear", 80],
      ["again", 73],
      ["clear", 100],
    ]);
  });

  it("marks words that were left out", async () => {
    learnerAnswer = assessment({ ...SAMPLE_SCORES, 京都: null });
    expect((await assess()).slice(0, 2)).toEqual([
      { start: 0, end: 2, result: "missed", score: 0, heardAt: null },
      {
        start: 2,
        end: 3,
        result: "clear",
        score: 100,
        heardAt: { fromMs: 500, toMs: 900 },
      },
    ]);
  });

  it("scores the sentence, mostly by its weakest side", async () => {
    learnerAnswer = assessment({ ...SAMPLE_SCORES, 京都: null });
    const { scores } = await createReadyService().assess(TEXT, LEARNER_WAV);
    expect(scores).toEqual({
      total: 85,
      accuracy: 100,
      fluency: 90,
      completeness: 78,
    });
  });

  it("does not let the other words hide one that went wrong", async () => {
    learnerAnswer = assessment({ ...SAMPLE_SCORES, 止まり: 15 });
    const { scores } = await createReadyService().assess(TEXT, LEARNER_WAV);
    expect(scores).toMatchObject({ total: 74, accuracy: 60 });
  });

  it("ignores words that are not in the text", async () => {
    const answer = assessment(SAMPLE_SCORES);
    const [{ Words }] = answer.NBest;
    Words.unshift({ ...Words[4], ErrorType: "Insertion" });
    learnerAnswer = answer;
    expect(await assess()).toHaveLength(5);
  });

  it.each([
    ["no speech", { RecognitionStatus: "InitialSilenceTimeout" }],
    ["only missed words", assessment({ 京都: null, に: null })],
  ])("returns no words for %s", async (_, answer) => {
    learnerAnswer = answer;
    expect(await createReadyService().assess(TEXT, LEARNER_WAV)).toEqual({
      scores: null,
      words: [],
    });
  });
});
