import {
  type ActivityPhrase,
  type CreateActivityRequest,
  createActivityRequestSchema,
  type CreatedActivity,
  type LearningLanguage,
  learningLanguageSchema,
  type TodayState,
  type TodaySyncRequest,
  todaySyncRequestSchema,
} from "@ie307/contracts";
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  StandardSchemaValidationPipe,
  UseGuards,
  UsePipes,
} from "@nestjs/common";
import { CurrentUser } from "../common/decorators/current-user.decorator.js";
import { AuthGuard } from "../common/guards/auth.guard.js";
import { LearnerThrottlerGuard } from "../common/guards/learner-throttler.guard.js";
import type { AccessTokenPayload } from "../common/types/auth.types.js";
import { CustomActivityService } from "./custom-activity.service.js";
import { TodayService } from "./today.service.js";

@Controller("today")
@UseGuards(AuthGuard)
@UsePipes(new StandardSchemaValidationPipe())
export class TodayController {
  constructor(
    private readonly todayService: TodayService,
    private readonly customActivityService: CustomActivityService,
  ) {}

  @Get("phrases")
  phrases(
    @CurrentUser() user: AccessTokenPayload,
    @Query("language", { schema: learningLanguageSchema })
    language: LearningLanguage,
  ): Promise<ActivityPhrase[]> {
    return this.todayService.getPhrases(user.sub, language);
  }

  /** Without actions this only reads the current state. */
  @Post("sync")
  @HttpCode(HttpStatus.OK)
  sync(
    @CurrentUser() user: AccessTokenPayload,
    @Body({ schema: todaySyncRequestSchema }) body: TodaySyncRequest,
  ): Promise<TodayState> {
    return this.todayService.sync(user.sub, body);
  }

  /** Writes phrases for an activity that has no ready-made ones. */
  @Post("activities")
  @UseGuards(LearnerThrottlerGuard)
  createActivity(
    @CurrentUser() user: AccessTokenPayload,
    @Body({ schema: createActivityRequestSchema }) body: CreateActivityRequest,
  ): Promise<CreatedActivity> {
    return this.customActivityService.create(user.sub, body);
  }
}
