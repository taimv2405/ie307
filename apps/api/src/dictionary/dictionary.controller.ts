import {
  type ActivityPhrase,
  type ReadTextRequest,
  readTextRequestSchema,
  type ReadTextResponse,
  type SaveDictionaryWordRequest,
  saveDictionaryWordRequestSchema,
} from "@ie307/contracts";
import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  StandardSchemaValidationPipe,
  UseGuards,
  UsePipes,
} from "@nestjs/common";
import { hours, minutes, Throttle } from "@nestjs/throttler";
import { CurrentUser } from "../common/decorators/current-user.decorator.js";
import { AuthGuard } from "../common/guards/auth.guard.js";
import { LearnerThrottlerGuard } from "../common/guards/learner-throttler.guard.js";
import type { AccessTokenPayload } from "../common/types/auth.types.js";
import { DictionaryService } from "./dictionary.service.js";

@Controller("dictionary")
@UseGuards(AuthGuard, LearnerThrottlerGuard)
@UsePipes(new StandardSchemaValidationPipe())
@Throttle({
  burst: { ttl: minutes(1), limit: 40 },
  daily: { ttl: hours(24), limit: 1500 },
})
export class DictionaryController {
  constructor(private readonly dictionary: DictionaryService) {}

  @Post("read")
  @HttpCode(HttpStatus.OK)
  read(
    @CurrentUser() user: AccessTokenPayload,
    @Body({ schema: readTextRequestSchema }) { text }: ReadTextRequest,
  ): Promise<ReadTextResponse> {
    return this.dictionary.read(user.sub, text);
  }

  @Post("phrases")
  addPhrase(
    @CurrentUser() user: AccessTokenPayload,
    @Body({ schema: saveDictionaryWordRequestSchema })
    body: SaveDictionaryWordRequest,
  ): Promise<ActivityPhrase> {
    return this.dictionary.addPhrase(user.sub, body);
  }
}
