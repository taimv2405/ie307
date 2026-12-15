import { Controller, Get } from "@nestjs/common";
import { ReadingsService } from "./readings.service.js";

@Controller("readings")
export class ReadingsController {
  constructor(private readonly readingsService: ReadingsService) {}

  @Get()
  findAll() {
    return this.readingsService.findAll();
  }
}
