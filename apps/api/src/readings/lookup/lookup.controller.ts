import {
  type WordLookup,
  type WordLookupRequest,
  wordLookupRequestSchema,
} from "@ie307/contracts";
import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  StandardSchemaValidationPipe,
  UseGuards,
  UsePipes,
} from "@nestjs/common";
import { CurrentUser } from "../../common/decorators/current-user.decorator.js";
import { AuthGuard } from "../../common/guards/auth.guard.js";
import type { AccessTokenPayload } from "../../common/types/auth.types.js";
import { idSchema } from "../../common/utils/id-schema.js";
import { WordLookupService } from "./word-lookup.service.js";

@Controller("sentences")
@UseGuards(AuthGuard)
@UsePipes(new StandardSchemaValidationPipe())
export class LookupController {
  constructor(private readonly wordLookupService: WordLookupService) {}

  @Post(":id/lookup")
  @HttpCode(HttpStatus.OK)
  lookUp(
    @CurrentUser() user: AccessTokenPayload,
    @Param("id", { schema: idSchema }) id: number,
    @Body({ schema: wordLookupRequestSchema }) { wordIndex }: WordLookupRequest,
  ): Promise<WordLookup> {
    return this.wordLookupService.lookUp(user.sub, id, wordIndex);
  }
}
