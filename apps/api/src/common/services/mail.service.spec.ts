import { createServer, type Server } from "node:net";
import { Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { afterEach, expect, it, vi } from "vitest";
import { MailService } from "./mail.service.js";

let server: Server | undefined;

afterEach(() => {
  server?.close();
  server = undefined;
});

async function listen(greeting: string) {
  const started = createServer((socket) => socket.end(greeting));
  server = started;
  await new Promise<void>((resolve) => {
    started.listen(0, "127.0.0.1", resolve);
  });
  const address = started.address();
  if (!address || typeof address === "string") throw new Error("No port");
  return address.port;
}

function send(port: number) {
  const service = new MailService(
    new ConfigService({
      SMTP_HOST: "127.0.0.1",
      SMTP_PORT: String(port),
      SMTP_USER: "a@example.com",
      SMTP_PASS: "secret",
    }),
  );
  return service.sendPasswordResetCode({
    to: "b@example.com",
    recipientName: "Linh",
    code: "123456",
    expiresInMinutes: 15,
  });
}

it.each([
  ["turns the mail down", "554 No service\r\n"],
  ["hangs up", ""],
])("reports an undelivered mail when the server %s", async (_, greeting) => {
  vi.spyOn(Logger.prototype, "error").mockReturnValueOnce();
  expect(await send(await listen(greeting))).toEqual({ delivered: false });
});
