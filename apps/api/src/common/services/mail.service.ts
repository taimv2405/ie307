import net from "node:net";
import tls from "node:tls";
import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
  buildResetCodeEmail,
  type ResetCodeEmailInput,
} from "./reset-code-email.js";

export interface MailDeliveryResult {
  delivered: boolean;
}

class SmtpClient {
  private socket: net.Socket | tls.TLSSocket;
  private buffer = "";
  private waiter: {
    resolve: (value: { code: number; message: string }) => void;
    reject: (err: Error) => void;
  } | null = null;

  constructor(socket: net.Socket | tls.TLSSocket) {
    this.socket = socket;
    this.attachListeners(socket);
  }

  private attachListeners(socket: net.Socket | tls.TLSSocket) {
    socket.setEncoding("utf8");
    socket.on("data", (chunk: string) => {
      this.buffer += chunk;
      this.flush();
    });
    socket.on("error", (err) => {
      if (this.waiter) {
        const current = this.waiter;
        this.waiter = null;
        current.reject(err);
      }
    });
    socket.on("close", () => {
      if (this.waiter) {
        const current = this.waiter;
        this.waiter = null;
        current.reject(new Error("SMTP connection closed unexpectedly"));
      }
    });
  }

  private flush() {
    if (!this.waiter || !this.buffer.endsWith("\r\n")) return;
    const lines = this.buffer.split("\r\n");
    if (lines.length < 2) return;
    const lastComplete = lines[lines.length - 2];
    if (!lastComplete || !/^\d{3} /.test(lastComplete)) return;

    const code = Number(lastComplete.slice(0, 3));
    const message = this.buffer.trim();
    this.buffer = "";
    const current = this.waiter;
    this.waiter = null;
    current.resolve({ code, message });
  }

  readResponse(): Promise<{ code: number; message: string }> {
    return new Promise((resolve, reject) => {
      this.waiter = { resolve, reject };
      this.flush();
    });
  }

  async command(
    line: string,
    expectedCodes: number[],
  ): Promise<{ code: number; message: string }> {
    this.socket.write(`${line}\r\n`);
    const res = await this.readResponse();
    if (!expectedCodes.includes(res.code)) {
      throw new Error(`SMTP error (${res.code}): ${res.message}`);
    }
    return res;
  }

  async upgradeToTls(host: string): Promise<void> {
    this.socket.removeAllListeners("data");
    this.socket.removeAllListeners("error");
    this.socket.removeAllListeners("close");

    await new Promise<void>((resolve, reject) => {
      const tlsSocket = tls.connect(
        {
          socket: this.socket,
          servername: host,
          rejectUnauthorized: true,
        },
        () => resolve(),
      );
      tlsSocket.once("error", reject);
      this.socket = tlsSocket;
      this.attachListeners(tlsSocket);
    });
  }

  async sendData(rawMessage: string): Promise<void> {
    const dotStuffed = rawMessage.replace(/\r?\n\./g, "\r\n..");
    this.socket.write(`${dotStuffed}\r\n.\r\n`);
    const res = await this.readResponse();
    if (res.code !== 250) {
      throw new Error(`SMTP DATA rejected (${res.code}): ${res.message}`);
    }
  }

  close() {
    this.socket.end();
  }
}

function normalizeSmtpPass(raw: string): string {
  // Gmail App Passwords are often pasted with spaces (e.g. "abcd efgh ijkl mnop")
  return raw.replace(/\s+/g, "");
}

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(private readonly config: ConfigService) {}

  isSmtpConfigured(): boolean {
    const user = this.config.get<string>("SMTP_USER")?.trim() ?? "";
    const pass = normalizeSmtpPass(
      this.config.get<string>("SMTP_PASS")?.trim() ?? "",
    );
    return user.length > 0 && pass.length > 0;
  }

  async sendPasswordResetCode(
    input: ResetCodeEmailInput,
  ): Promise<MailDeliveryResult> {
    if (!this.isSmtpConfigured()) {
      this.logger.warn(
        `SMTP_USER/SMTP_PASS not set — password reset code for ${input.to}: ${input.code} (expires in ${input.expiresInMinutes}m)`,
      );
      return { delivered: false };
    }

    const host =
      this.config.get<string>("SMTP_HOST")?.trim() || "smtp.gmail.com";
    const port = Number(this.config.get<string>("SMTP_PORT") || "465");
    const user = this.config.getOrThrow<string>("SMTP_USER").trim();
    const pass = normalizeSmtpPass(
      this.config.getOrThrow<string>("SMTP_PASS").trim(),
    );
    const from = this.config.get<string>("SMTP_FROM")?.trim() || user;
    const useImplicitTls = port === 465;

    const socket = await new Promise<net.Socket | tls.TLSSocket>(
      (resolve, reject) => {
        const s = useImplicitTls
          ? tls.connect({ host, port, servername: host, timeout: 15_000 }, () =>
              resolve(s),
            )
          : net.connect({ host, port, timeout: 15_000 }, () => resolve(s));
        s.once("error", reject);
        s.once("timeout", () => {
          s.destroy();
          reject(new Error("SMTP connection timed out"));
        });
      },
    );

    const client = new SmtpClient(socket);
    try {
      const greeting = await client.readResponse();
      if (greeting.code !== 220) {
        throw new Error(`Unexpected SMTP greeting (${greeting.code})`);
      }

      await client.command("EHLO localhost", [250]);

      if (!useImplicitTls) {
        await client.command("STARTTLS", [220]);
        await client.upgradeToTls(host);
        await client.command("EHLO localhost", [250]);
      }

      await client.command("AUTH LOGIN", [334]);
      await client.command(Buffer.from(user, "utf8").toString("base64"), [334]);
      await client.command(Buffer.from(pass, "utf8").toString("base64"), [235]);

      await client.command(`MAIL FROM:<${user}>`, [250]);
      await client.command(`RCPT TO:<${input.to}>`, [250, 251]);
      await client.command("DATA", [354]);

      await client.sendData(buildResetCodeEmail(input, from));
      await client.command("QUIT", [221]);
      return { delivered: true };
    } finally {
      client.close();
    }
  }
}
