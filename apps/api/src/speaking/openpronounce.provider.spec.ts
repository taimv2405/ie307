import { ConfigService } from "@nestjs/config";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  normalizeAssessment,
  OpenPronounceProvider,
} from "./openpronounce.provider.js";

const sample = {
  reliable: true,
  reasons: [],
  transcribe: "COULD",
  scores: { total: 78, accuracy: 85.4, fluency: 84.1, prosodic: 81 },
  differences: {
    words: [
      {
        position: 0,
        word: "could",
        mispronounced: false,
        start: 0.12,
        end: 0.3,
        phones: [{ expected: "k", heard: "k", confidence: 0.006 }],
      },
    ],
  },
};

describe("normalizeAssessment", () => {
  it("exposes partial content without unreliable scores or phones", () => {
    const result = normalizeAssessment(
      {
        ...sample,
        reliable: false,
        reasons: ["the recording does not match the sentence"],
        transcribe: "GOOD YOU STAD AGAIN",
        audio_quality: { issues: [] },
      },
      "Could you say that again?",
    );
    expect(result.assessmentMode).toBe("partial");
    expect(result.content?.wordErrorRate).toBe(0.6);
    expect(result.scores).toBeNull();
    expect(result.words).toEqual([]);
  });

  it("exposes missing words independently for reliable assessments", () => {
    const result = normalizeAssessment(
      {
        ...sample,
        differences: {
          words: [
            {
              ...sample.differences.words[0],
              missing: true,
              missing_confidence: 0.998,
            },
          ],
        },
      },
      "could",
    );
    expect(result.assessmentMode).toBe("full");
    expect(result.missingWords).toEqual([
      { position: 0, word: "could", confidence: 0.998 },
    ]);
  });

  it("returns retry for audio quality failures", () => {
    const result = normalizeAssessment(
      { ...sample, reliable: false, reasons: ["recording silent"] },
      "could",
    );
    expect(result.assessmentMode).toBe("retry");
    expect(result.content).toBeNull();
    expect(result.scores).toBeNull();
  });

  it.each([
    ["flagged", false, ["recording too short"]],
    ["not flagged", true, []],
  ])(
    "asks for a new recording when one shorter than the sentence is %s",
    (_, reliable, reasons) => {
      const result = normalizeAssessment(
        {
          reliable,
          reasons,
          transcribe: "",
          audio_quality: { issues: [] },
          scores: null,
          differences: { errors: [] },
        },
        "Could you say that again?",
      );
      expect(result).toMatchObject({
        reliable: false,
        assessmentMode: "retry",
        scores: null,
        words: [],
      });
    },
  );

  it("maps scores and phonemes without inventing confidence scores", () => {
    const result = normalizeAssessment(sample);
    expect(result.scores?.overall).toBe(78);
    expect(result.words[0]?.phonemes).toEqual([
      { expected: "k", heard: "k", confidence: 0.006 },
    ]);
  });

  it("normalizes whitespace in matched, missing and substituted phones", () => {
    const result = normalizeAssessment({
      ...sample,
      differences: {
        words: [
          {
            ...sample.differences.words[0],
            phones: [
              { expected: " k ", heard: "k" },
              { expected: "u", heard: "  " },
              { expected: "eɪ", heard: " aɪ " },
            ],
          },
        ],
      },
    });
    expect(result.words[0]?.phonemes).toEqual([
      { expected: "k", heard: "k" },
      { expected: "u", heard: "" },
      { expected: "eɪ", heard: "aɪ" },
    ]);
  });

  it("suppresses scores and words for unreliable recordings", () => {
    const result = normalizeAssessment({
      ...sample,
      reliable: false,
      reasons: ["recording silent"],
    });
    expect(result.scores).toBeNull();
    expect(result.words).toEqual([]);
    expect(result.reasons).toEqual(["recording silent"]);
  });

  it("rejects malformed upstream responses", () => {
    expect(() => normalizeAssessment({})).toThrow();
  });
});

describe("OpenPronounceProvider HTTP mapping", () => {
  const audio = {
    buffer: Buffer.from("sample"),
    mimetype: "audio/wav",
    originalname: "sample.wav",
  };
  const provider = new OpenPronounceProvider(
    new ConfigService({
      OPENPRONOUNCE_URL: "http://127.0.0.1:8001",
      OPENPRONOUNCE_TIMEOUT_MS: "60000",
    }),
  );

  afterEach(() => vi.unstubAllGlobals());

  it.each([
    [503, 503],
    [504, 504],
    [500, 502],
  ])("maps upstream %i to %i", async (upstream, expected) => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: upstream })),
    );
    await expect(provider.assess(audio, "Could")).rejects.toMatchObject({
      status: expected,
    });
  });

  it("maps network failure to 502", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network")));
    await expect(provider.assess(audio, "Could")).rejects.toMatchObject({
      status: 502,
    });
  });

  it("maps malformed response to 502", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({})));
    await expect(provider.assess(audio, "Could")).rejects.toMatchObject({
      status: 502,
    });
  });

  it("normalizes successful responses", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json(sample)));
    await expect(provider.assess(audio, "Could")).resolves.toMatchObject({
      reliable: true,
      scores: { overall: 78 },
    });
  });
});
