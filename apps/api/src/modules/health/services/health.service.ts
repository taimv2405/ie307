import { Injectable } from "@nestjs/common";

@Injectable()
export class HealthService {
  getHello(): string {
    return "Hello World!";
  }

  getStatus(): { status: "ok"; timestamp: string } {
    return {
      status: "ok",
      timestamp: new Date().toISOString(),
    };
  }
}
