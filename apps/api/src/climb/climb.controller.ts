import {
  type BuildBridgeRequest,
  buildBridgeRequestSchema,
  type ClimbResponse,
  type ClimbWishesResponse,
  type GoToFloorRequest,
  goToFloorRequestSchema,
  type HangWishRequest,
  hangWishRequestSchema,
  leaderboardScopeSchema,
  type WeekBoardResponse,
} from "@ie307/contracts";
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  StandardSchemaValidationPipe,
  UseGuards,
  UsePipes,
} from "@nestjs/common";
import { CurrentUser } from "../common/decorators/current-user.decorator.js";
import { AuthGuard } from "../common/guards/auth.guard.js";
import type { AccessTokenPayload } from "../common/types/auth.types.js";
import { ClimbService } from "./climb.service.js";

@Controller("climb")
@UseGuards(AuthGuard)
@UsePipes(new StandardSchemaValidationPipe())
export class ClimbController {
  constructor(private readonly climbService: ClimbService) {}

  @Get()
  climb(@CurrentUser() user: AccessTokenPayload): Promise<ClimbResponse> {
    return this.climbService.getClimb(user.sub);
  }

  @Put("floor")
  goToFloor(
    @CurrentUser() user: AccessTokenPayload,
    @Body({ schema: goToFloorRequestSchema }) { floor }: GoToFloorRequest,
  ): Promise<ClimbResponse> {
    return this.climbService.goToFloor(user.sub, floor);
  }

  @Get("week")
  week(
    @CurrentUser() user: AccessTokenPayload,
    @Query("scope") scope?: string,
  ): Promise<WeekBoardResponse> {
    return this.climbService.getWeek(
      user.sub,
      leaderboardScopeSchema.catch("world").parse(scope),
    );
  }

  @Put("bridge")
  buildBridge(
    @CurrentUser() user: AccessTokenPayload,
    @Body({ schema: buildBridgeRequestSchema })
    { partnerId }: BuildBridgeRequest,
  ): Promise<ClimbResponse> {
    return this.climbService.buildBridge(user.sub, partnerId);
  }

  @Get("wishes")
  wishes(
    @CurrentUser() user: AccessTokenPayload,
  ): Promise<ClimbWishesResponse> {
    return this.climbService.getWishes(user.sub);
  }

  @Put("wish")
  hangWish(
    @CurrentUser() user: AccessTokenPayload,
    @Body({ schema: hangWishRequestSchema }) wish: HangWishRequest,
  ): Promise<ClimbWishesResponse> {
    return this.climbService.hangWish(user.sub, wish);
  }

  @Delete("wish")
  takeWishDown(
    @CurrentUser() user: AccessTokenPayload,
  ): Promise<ClimbWishesResponse> {
    return this.climbService.takeWishDown(user.sub);
  }

  @Post("wishes/:id/report")
  @HttpCode(HttpStatus.OK)
  reportWish(
    @CurrentUser() user: AccessTokenPayload,
    @Param("id", ParseIntPipe) id: number,
  ): Promise<ClimbWishesResponse> {
    return this.climbService.reportWish(user.sub, id);
  }
}
