import type { Reading, ReadingSummary } from "@ie307/contracts";
import {
  Controller,
  Get,
  NotFoundException,
  Param,
  StandardSchemaValidationPipe,
  UseGuards,
  UsePipes,
} from "@nestjs/common";
import { CurrentUser } from "../common/decorators/current-user.decorator.js";
import { AuthGuard } from "../common/guards/auth.guard.js";
import type { AccessTokenPayload } from "../common/types/auth.types.js";
import { idSchema } from "../common/utils/id-schema.js";
import { ReadingsService } from "./readings.service.js";

@Controller("readings")
@UseGuards(AuthGuard)
@UsePipes(new StandardSchemaValidationPipe())
export class ReadingsController {
  constructor(private readonly readingsService: ReadingsService) {}

  @Get()
  async findAll(
    @CurrentUser() user: AccessTokenPayload,
  ): Promise<ReadingSummary[]> {
    const readings = await this.readingsService.findAll(user.sub);
    return readings.map((reading) => ({
      ...reading,
      createdAt: reading.createdAt.toISOString(),
    }));
  }

  @Get(":id")
  async findOne(
    @CurrentUser() user: AccessTokenPayload,
    @Param("id", { schema: idSchema }) id: number,
  ): Promise<Reading> {
    const reading = await this.readingsService.findOne(user.sub, id);
    if (!reading) {
      throw new NotFoundException(`Reading ${id} not found`);
    }
    return { ...reading, createdAt: reading.createdAt.toISOString() };
  }
}
