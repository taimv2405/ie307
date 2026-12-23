import type { SpeakingAssessment } from "@ie307/contracts";

export interface SpeakingAudio {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
}

export interface AssessmentProvider {
  assess(
    audio: SpeakingAudio,
    referenceText: string,
  ): Promise<SpeakingAssessment>;
}
