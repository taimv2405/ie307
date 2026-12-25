import {
  type PushTokenRequest,
  pushTokenRequestSchema,
} from "@ie307/contracts";
import {
  Body,
  Controller,
  Delete,
  Param,
  Put,
  StandardSchemaValidationPipe,
  UseGuards,
  UsePipes,
} from "@nestjs/common";
import { CurrentUser } from "../common/decorators/current-user.decorator.js";
import { AuthGuard } from "../common/guards/auth.guard.js";
import type { AccessTokenPayload } from "../common/types/auth.types.js";
import { PushService } from "./push.service.js";

@Controller("notifications")
@UseGuards(AuthGuard)
@UsePipes(new StandardSchemaValidationPipe())
export class NotificationsController {
  constructor(private readonly pushService: PushService) {}

  @Put("push-tokens")
  register(
    @CurrentUser() user: AccessTokenPayload,
    @Body({ schema: pushTokenRequestSchema }) body: PushTokenRequest,
  ) {
    return this.pushService.register(user.sub, body);
  }

  @Delete("push-tokens/:token")
  unregister(
    @CurrentUser() user: AccessTokenPayload,
    @Param("token") token: string,
  ) {
    return this.pushService.unregister(user.sub, token);
  }
}
