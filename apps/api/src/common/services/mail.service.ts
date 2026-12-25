import crypto from "node:crypto";
import net from "node:net";
import tls from "node:tls";
import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

export interface SendResetCodeEmailInput {
  to: string;
  recipientName: string;
  code: string;
  expiresInMinutes: number;
}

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

function encodeMimeHeader(value: string): string {
  return `=?UTF-8?B?${Buffer.from(value, "utf8").toString("base64")}?=`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildResetEmailHtml(input: SendResetCodeEmailInput): string {
  const safeName = escapeHtml(input.recipientName);
  const safeCode = escapeHtml(input.code);
  return [
    "<!DOCTYPE html>",
    '<html lang="vi"><body style="margin:0;padding:24px;background:#F4F2EE;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;color:#16151B;">',
    '<div style="max-width:440px;margin:0 auto;background:#FFFFFF;border-radius:24px;padding:32px 28px;border:1px solid rgba(22,21,27,0.09);">',
    '<div style="width:42px;height:42px;border-radius:12px;background:linear-gradient(120deg,#7B61FF,#3D8BFF 55%,#1FB89A);margin-bottom:20px;"></div>',
    '<h2 style="margin:0 0 8px;font-size:22px;font-weight:800;letter-spacing:-0.4px;">Mã khôi phục mật khẩu</h2>',
    `<p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#57535F;">Xin chào <strong>${safeName}</strong>, hãy nhập mã xác nhận 6 chữ số bên dưới để đặt lại mật khẩu tài khoản của bạn:</p>`,
    `<div style="background:#F5F3EF;border-radius:16px;padding:18px;text-align:center;font-size:32px;font-weight:800;letter-spacing:10px;color:#16151B;">${safeCode}</div>`,
    `<p style="margin:18px 0 0;font-size:12.5px;line-height:1.6;color:#8E8A97;">Mã có hiệu lực trong <strong>${input.expiresInMinutes} phút</strong>. Nếu bạn không yêu cầu đặt lại mật khẩu, hãy bỏ qua email này.</p>`,
    "</div></body></html>",
  ].join("");
}

function normalizeSmtpPass(raw: string): string {
  // Gmail App Passwords are often pasted with spaces (e.g. "abcd efgh ijkl mnop")
  return raw.replace(/\s+/g, "");
}

function wrapBase64(b64: string): string {
  return b64.replace(/.{1,76}/g, "$&\r\n").trimEnd();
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
    input: SendResetCodeEmailInput,
  ): Promise<MailDeliveryResult> {
    if (!this.isSmtpConfigured()) {
      this.logger.warn(
        `SMTP_USER/SMTP_PASS not set — password reset code for ${input.to}: ${input.code} (expires in ${input.expiresInMinutes}m)`,
      );
      return { delivered: false };
    }

    try {
      await this.deliver(input);
      return { delivered: true };
    } catch (error) {
      this.logger.error(
        "Could not send the password reset code",
        error instanceof Error ? error.stack : error,
      );
      return { delivered: false };
    }
  }

  private async deliver(input: SendResetCodeEmailInput) {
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

      const htmlBody = buildResetEmailHtml(input);
      const base64Body = wrapBase64(
        Buffer.from(htmlBody, "utf8").toString("base64"),
      );
      const domain = user.includes("@") ? user.split("@")[1] : host;
      const mimeMessage = [
        `Date: ${new Date().toUTCString()}`,
        `Message-ID: <${crypto.randomUUID()}@${domain}>`,
        `From: ${from}`,
        `To: ${input.to}`,
        `Subject: ${encodeMimeHeader("Mã khôi phục mật khẩu (6 chữ số)")}`,
        "MIME-Version: 1.0",
        'Content-Type: text/html; charset="UTF-8"',
        "Content-Transfer-Encoding: base64",
        "",
        base64Body,
      ].join("\r\n");

      await client.sendData(mimeMessage);
      void client.command("QUIT", [221]).catch(() => undefined);
    } finally {
      client.close();
    }
  }
}
