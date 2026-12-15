import type { Reading, ReadingSummary } from "@ie307/contracts";
import {
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
} from "@nestjs/common";
import { ReadingsService } from "./readings.service.js";

@Controller("readings")
export class ReadingsController {
  constructor(private readonly readingsService: ReadingsService) {}

  @Get()
  async findAll(): Promise<ReadingSummary[]> {
    const readings = await this.readingsService.findAll();
    return readings.map((reading) => ({
      ...reading,
      createdAt: reading.createdAt.toISOString(),
    }));
  }

  @Get(":id")
  async findOne(@Param("id", ParseIntPipe) id: number): Promise<Reading> {
    const reading = await this.readingsService.findOne(id);
    if (!reading) {
      throw new NotFoundException(`Reading ${id} not found`);
    }
    return { ...reading, createdAt: reading.createdAt.toISOString() };
  }
}
