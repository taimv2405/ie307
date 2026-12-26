import { type FeedbackRequest, feedbackRequestSchema } from "@ie307/contracts";
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  StandardSchemaValidationPipe,
  UseGuards,
  UsePipes,
} from "@nestjs/common";
import { CurrentUser } from "../common/decorators/current-user.decorator.js";
import { Roles } from "../common/decorators/roles.decorator.js";
import { AuthGuard } from "../common/guards/auth.guard.js";
import { LearnerThrottlerGuard } from "../common/guards/learner-throttler.guard.js";
import { RolesGuard } from "../common/guards/roles.guard.js";
import type { AccessTokenPayload } from "../common/types/auth.types.js";
import { FeedbackService } from "./feedback.service.js";

@Controller("feedback")
@UseGuards(AuthGuard)
@UsePipes(new StandardSchemaValidationPipe())
export class FeedbackController {
  constructor(private readonly feedbackService: FeedbackService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  @UseGuards(LearnerThrottlerGuard)
  send(
    @CurrentUser() user: AccessTokenPayload,
    @Body({ schema: feedbackRequestSchema }) body: FeedbackRequest,
  ) {
    return this.feedbackService.save(user.sub, body);
  }

  @Get()
  @UseGuards(RolesGuard)
  @Roles("admin")
  list() {
    return this.feedbackService.list();
  }
}
