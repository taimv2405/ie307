import crypto from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import tls from "node:tls";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.resolve(__dirname, "..", ".env");

function loadDotEnv(file) {
  if (!fs.existsSync(file)) return;
  const content = fs.readFileSync(file, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

loadDotEnv(envPath);

const host = (process.env.SMTP_HOST || "smtp.gmail.com").trim();
const port = Number(process.env.SMTP_PORT || "465");
const user = (process.env.SMTP_USER || "").trim();
const pass = (process.env.SMTP_PASS || "").replace(/\s+/g, "");
const from = (process.env.SMTP_FROM || user).trim();
const to = (process.argv[2] || user).trim();

if (!user || !pass) {
  console.error(
    "Missing SMTP_USER or SMTP_PASS in apps/api/.env.\n" +
      "Set SMTP_USER=<your-gmail>@gmail.com and SMTP_PASS=<16-char Gmail App Password> first.",
  );
  process.exit(1);
}

class SmtpClient {
  constructor(socket) {
    this.socket = socket;
    this.buffer = "";
    this.waiter = null;
    this.attach(socket);
  }

  attach(socket) {
    socket.setEncoding("utf8");
    socket.on("data", (chunk) => {
      this.buffer += chunk;
      this.flush();
    });
    socket.on("error", (err) => {
      if (this.waiter) {
        const w = this.waiter;
        this.waiter = null;
        w.reject(err);
      }
    });
    socket.on("close", () => {
      if (this.waiter) {
        const w = this.waiter;
        this.waiter = null;
        w.reject(new Error("SMTP connection closed unexpectedly"));
      }
    });
  }

  flush() {
    if (!this.waiter || !this.buffer.endsWith("\r\n")) return;
    const lines = this.buffer.split("\r\n");
    const last = lines[lines.length - 2];
    if (!last || !/^\d{3} /.test(last)) return;
    const code = Number(last.slice(0, 3));
    const message = this.buffer.trim();
    this.buffer = "";
    const w = this.waiter;
    this.waiter = null;
    w.resolve({ code, message });
  }

  readResponse() {
    return new Promise((resolve, reject) => {
      this.waiter = { resolve, reject };
      this.flush();
    });
  }

  async command(line, expectedCodes) {
    this.socket.write(`${line}\r\n`);
    const res = await this.readResponse();
    if (!expectedCodes.includes(res.code)) {
      throw new Error(`SMTP error (${res.code}): ${res.message}`);
    }
    return res;
  }

  async upgradeToTls(servername) {
    this.socket.removeAllListeners("data");
    this.socket.removeAllListeners("error");
    this.socket.removeAllListeners("close");
    await new Promise((resolve, reject) => {
      const tlsSock = tls.connect(
        { socket: this.socket, servername, rejectUnauthorized: true },
        () => resolve(),
      );
      tlsSock.once("error", reject);
      this.socket = tlsSock;
      this.attach(tlsSock);
    });
  }

  async sendData(rawMessage) {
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

const useImplicitTls = port === 465;
console.log(
  `Connecting to ${host}:${port} (${useImplicitTls ? "SSL/TLS" : "STARTTLS"}) as ${user}...`,
);

const socket = await new Promise((resolve, reject) => {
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
});

const client = new SmtpClient(socket);
try {
  const greeting = await client.readResponse();
  if (greeting.code !== 220) {
    throw new Error(
      `Unexpected SMTP greeting (${greeting.code}): ${greeting.message}`,
    );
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
  console.log("SMTP authentication succeeded!");

  await client.command(`MAIL FROM:<${user}>`, [250]);
  await client.command(`RCPT TO:<${to}>`, [250, 251]);
  await client.command("DATA", [354]);

  const subject = `=?UTF-8?B?${Buffer.from("Kiểm tra Gmail SMTP thành công", "utf8").toString("base64")}?=`;
  const html =
    '<div style="font-family:sans-serif;padding:20px;"><h2>Gmail SMTP hoạt động!</h2><p>Cấu hình gửi mã OTP khôi phục mật khẩu đã sẵn sàng.</p></div>';
  const body = Buffer.from(html, "utf8")
    .toString("base64")
    .replace(/.{1,76}/g, "$&\r\n")
    .trimEnd();
  const domain = user.includes("@") ? user.split("@")[1] : host;

  const mime = [
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: <${crypto.randomUUID()}@${domain}>`,
    `From: ${from}`,
    `To: ${to}`,
    `Subject: ${subject}`,
    "MIME-Version: 1.0",
    'Content-Type: text/html; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    body,
  ].join("\r\n");

  await client.sendData(mime);
  await client.command("QUIT", [221]);
  console.log(`Test email sent to ${to}. Check your inbox!`);
} catch (err) {
  console.error("SMTP test failed:", err instanceof Error ? err.message : err);
  process.exitCode = 1;
} finally {
  client.close();
}
