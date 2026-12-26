import {
  type DeleteAccountRequest,
  deleteAccountRequestSchema,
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
import { CurrentUser } from "../common/decorators/current-user.decorator.js";
import { AuthGuard } from "../common/guards/auth.guard.js";
import { LearnerThrottlerGuard } from "../common/guards/learner-throttler.guard.js";
import type { AccessTokenPayload } from "../common/types/auth.types.js";
import { AccountService } from "./account.service.js";

@Controller("account")
@UseGuards(AuthGuard, LearnerThrottlerGuard)
@UsePipes(new StandardSchemaValidationPipe())
export class AccountController {
  constructor(private readonly accountService: AccountService) {}

  @Post("delete")
  @HttpCode(HttpStatus.OK)
  deleteAccount(
    @CurrentUser() user: AccessTokenPayload,
    @Body({ schema: deleteAccountRequestSchema }) body: DeleteAccountRequest,
  ) {
    return this.accountService.deleteAccount(user.sub, body);
  }
}
