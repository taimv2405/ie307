import type { SpeakingAssessment } from "@ie307/contracts";
import { Injectable, ServiceUnavailableException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { SpeakingAudio } from "./assessment.provider.js";
import { OpenPronounceProvider } from "./openpronounce.provider.js";

@Injectable()
export class SpeakingService {
  constructor(
    private readonly config: ConfigService,
    private readonly openPronounce: OpenPronounceProvider,
  ) {}

  async assess(
    audio: SpeakingAudio,
    referenceText: string,
  ): Promise<SpeakingAssessment> {
    const provider = this.config.get<string>("SPEAKING_ASSESSMENT_PROVIDER");
    if (provider === "mock") {
      return {
        provider: "mock",
        reliable: false,
        scores: null,
        transcript: "",
        reasons: ["Mock provider: no real assessment performed"],
        words: [],
      };
    }
    if (provider !== "openpronounce") {
      throw new ServiceUnavailableException(
        "Speaking assessment provider not configured",
      );
    }
    return this.openPronounce.assess(audio, referenceText);
  }
}
