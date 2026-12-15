import type { ReadingSummary } from "@ie307/contracts";
import { Controller, Get } from "@nestjs/common";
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
}
