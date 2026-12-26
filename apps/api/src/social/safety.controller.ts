import {
  type BlockedLearnersResponse,
  type ReportRequest,
  reportRequestSchema,
} from "@ie307/contracts";
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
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
import { SafetyService } from "./safety.service.js";
import { toUserId } from "./to-user-id.js";

@Controller("social")
@UseGuards(AuthGuard)
@UsePipes(new StandardSchemaValidationPipe())
export class SafetyController {
  constructor(private readonly safetyService: SafetyService) {}

  @Get("blocks")
  blocked(
    @CurrentUser() user: AccessTokenPayload,
  ): Promise<BlockedLearnersResponse> {
    return this.safetyService.getBlocked(user.sub);
  }

  @Put("blocks/:userId")
  block(
    @CurrentUser() user: AccessTokenPayload,
    @Param("userId") rawUserId: string,
  ): Promise<BlockedLearnersResponse> {
    return this.safetyService.block(user.sub, toUserId(rawUserId));
  }

  @Delete("blocks/:userId")
  unblock(
    @CurrentUser() user: AccessTokenPayload,
    @Param("userId") rawUserId: string,
  ): Promise<BlockedLearnersResponse> {
    return this.safetyService.unblock(user.sub, toUserId(rawUserId));
  }

  @Post("users/:userId/reports")
  @HttpCode(HttpStatus.OK)
  @UseGuards(LearnerThrottlerGuard)
  report(
    @CurrentUser() user: AccessTokenPayload,
    @Param("userId") rawUserId: string,
    @Body({ schema: reportRequestSchema }) body: ReportRequest,
  ) {
    return this.safetyService.report(user.sub, toUserId(rawUserId), body);
  }

  @Get("reports")
  @UseGuards(RolesGuard)
  @Roles("admin")
  reports() {
    return this.safetyService.listReports();
  }
}
