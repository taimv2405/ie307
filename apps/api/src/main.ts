import type { Server } from "node:http";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { AppModule } from "./app.module.js";
import { SocialRealtimeHub } from "./social/ws-hub.js";

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.useBodyParser("json", { limit: "2mb" });
  app.enableCors();
  app.enableShutdownHooks();
  app.get(SocialRealtimeHub).attach(app.getHttpServer() as Server);
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
