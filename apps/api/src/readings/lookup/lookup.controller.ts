import {
  type ActivityPhrase,
  type ReadTextResponse,
  type SaveReadingWordRequest,
  saveReadingWordRequestSchema,
  type SentenceWordsRequest,
  sentenceWordsRequestSchema,
  type SentenceWordsResponse,
  type WordLookup,
  type WordLookupRequest,
  wordLookupRequestSchema,
} from "@ie307/contracts";
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  StandardSchemaValidationPipe,
  UseGuards,
  UsePipes,
} from "@nestjs/common";
import { hours, minutes, Throttle } from "@nestjs/throttler";
import { CurrentUser } from "../../common/decorators/current-user.decorator.js";
import { AuthGuard } from "../../common/guards/auth.guard.js";
import { LearnerThrottlerGuard } from "../../common/guards/learner-throttler.guard.js";
import type { AccessTokenPayload } from "../../common/types/auth.types.js";
import { WordLookupService } from "./word-lookup.service.js";

@Controller("sentences")
@UseGuards(AuthGuard, LearnerThrottlerGuard)
@UsePipes(new StandardSchemaValidationPipe())
@Throttle({
  burst: { ttl: minutes(1), limit: 60 },
  daily: { ttl: hours(24), limit: 1500 },
})
export class LookupController {
  constructor(private readonly wordLookupService: WordLookupService) {}

  @Get(":id/words")
  getWords(
    @CurrentUser() user: AccessTokenPayload,
    @Param("id", ParseIntPipe) id: number,
  ): Promise<ReadTextResponse> {
    return this.wordLookupService.getWords(user.sub, id);
  }

  @Post("words")
  @HttpCode(HttpStatus.OK)
  @Throttle({
    burst: { ttl: minutes(1), limit: 40 },
    daily: { ttl: hours(24), limit: 400 },
  })
  getWordsOfMany(
    @CurrentUser() user: AccessTokenPayload,
    @Body({ schema: sentenceWordsRequestSchema }) { ids }: SentenceWordsRequest,
  ): Promise<SentenceWordsResponse> {
    return this.wordLookupService.getWordsOfMany(user.sub, ids);
  }

  @Post(":id/lookup")
  @HttpCode(HttpStatus.OK)
  lookUp(
    @CurrentUser() user: AccessTokenPayload,
    @Param("id", ParseIntPipe) id: number,
    @Body({ schema: wordLookupRequestSchema }) body: WordLookupRequest,
  ): Promise<WordLookup> {
    return this.wordLookupService.lookUp(user.sub, id, body);
  }

  @Post(":id/phrases")
  addPhrase(
    @CurrentUser() user: AccessTokenPayload,
    @Param("id", ParseIntPipe) id: number,
    @Body({ schema: saveReadingWordRequestSchema })
    body: SaveReadingWordRequest,
  ): Promise<ActivityPhrase> {
    return this.wordLookupService.addPhrase(user.sub, id, body);
  }
}
