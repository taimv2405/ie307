import { speakingRequestSchema } from "@ie307/contracts";
import {
  BadRequestException,
  Body,
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import type { SpeakingAudio } from "./assessment.provider.js";
import { SpeakingService } from "./speaking.service.js";

@Controller("speaking")
export class SpeakingController {
  constructor(private readonly speakingService: SpeakingService) {}

  @Post("assess")
  @UseInterceptors(
    FileInterceptor("audio", {
      limits: { fileSize: 10 * 1024 * 1024, files: 1, fields: 1 },
    }),
  )
  assess(
    @UploadedFile() audio: SpeakingAudio | undefined,
    @Body() body: unknown,
  ) {
    const request = speakingRequestSchema.safeParse(body);
    if (!request.success || !audio?.buffer.length) {
      throw new BadRequestException("Audio and referenceText are required");
    }
    const bytes = audio.buffer;
    const wav =
      bytes.length >= 12 &&
      bytes.toString("ascii", 0, 4) === "RIFF" &&
      bytes.toString("ascii", 8, 12) === "WAVE";
    const m4a = bytes.length >= 12 && bytes.toString("ascii", 4, 8) === "ftyp";
    if (!wav && !m4a) {
      throw new BadRequestException("Only WAV and M4A audio are supported");
    }
    return this.speakingService.assess(
      {
        buffer: bytes,
        mimetype: wav ? "audio/wav" : "audio/mp4",
        originalname: wav ? "recording.wav" : "recording.m4a",
      },
      request.data.referenceText,
    );
  }
}
