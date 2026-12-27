import {
  MAX_SHADOWING_BYTES,
  type ShadowingRequest,
  shadowingRequestSchema,
  type ShadowingResult,
  type ShadowingSample,
} from "@ie307/contracts";
import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  StandardSchemaValidationPipe,
  UploadedFile,
  UseGuards,
  UseInterceptors,
  UsePipes,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { hours, minutes, Throttle } from "@nestjs/throttler";
import { AuthGuard } from "../common/guards/auth.guard.js";
import { LearnerThrottlerGuard } from "../common/guards/learner-throttler.guard.js";
import { isShadowingWav } from "./is-shadowing-wav.js";
import { ShadowingService } from "./shadowing.service.js";

@Controller("shadowing")
@UseGuards(AuthGuard, LearnerThrottlerGuard)
@UsePipes(new StandardSchemaValidationPipe())
export class ShadowingController {
  constructor(private readonly shadowing: ShadowingService) {}

  @Post("sample")
  @HttpCode(HttpStatus.OK)
  @Throttle({
    burst: { ttl: minutes(1), limit: 40 },
    daily: { ttl: hours(24), limit: 600 },
  })
  sample(
    @Body({ schema: shadowingRequestSchema }) { text }: ShadowingRequest,
  ): Promise<ShadowingSample> {
    return this.shadowing.getSample(text);
  }

  @Post("assess")
  @HttpCode(HttpStatus.OK)
  @Throttle({
    burst: { ttl: minutes(1), limit: 15 },
    daily: { ttl: hours(24), limit: 200 },
  })
  @UseInterceptors(
    FileInterceptor("audio", {
      limits: { fileSize: MAX_SHADOWING_BYTES, files: 1, fields: 1 },
    }),
  )
  assess(
    @UploadedFile() audio: { buffer: Buffer } | undefined,
    @Body({ schema: shadowingRequestSchema }) { text }: ShadowingRequest,
  ): Promise<ShadowingResult> {
    if (!audio) {
      throw new BadRequestException("A recording is required");
    }
    if (!isShadowingWav(audio.buffer)) {
      throw new BadRequestException(
        "The recording must be a 16 kHz mono 16-bit WAV file",
      );
    }
    return this.shadowing.assess(text, audio.buffer);
  }
}
