import crypto from "node:crypto";
import { readFileSync } from "node:fs";

export type EmailLanguage = "en" | "vi";

export interface ResetCodeEmailInput {
  to: string;
  recipientName: string;
  code: string;
  expiresInMinutes: number;
  language: EmailLanguage;
}

const APP_NAME = "Mizuchi";

const LOGO = readFileSync(new URL("../assets/mail-logo.png", import.meta.url));

const COPY = {
  vi: {
    subject: (code: string) => `${code} là mã đặt lại mật khẩu ${APP_NAME}`,
    title: "Đặt lại mật khẩu",
    intro: (name: string) =>
      `Chào ${name}, nhập mã này trong app để đặt mật khẩu mới:`,
    expiry: (minutes: number) =>
      `Mã có hiệu lực trong ${minutes} phút. Đừng gửi mã cho bất kỳ ai.`,
    ignore:
      "Nếu bạn không yêu cầu, hãy bỏ qua mail này, mật khẩu của bạn vẫn giữ nguyên.",
    footer: `Mail tự động từ ${APP_NAME}, app học ngoại ngữ.`,
  },
  en: {
    subject: (code: string) =>
      `${code} is your ${APP_NAME} password reset code`,
    title: "Reset your password",
    intro: (name: string) =>
      `Hi ${name}, enter this code in the app to set a new password:`,
    expiry: (minutes: number) =>
      `The code works for ${minutes} minutes. Don't share it with anyone.`,
    ignore:
      "If you didn't ask for this, ignore this email. Your password stays the same.",
    footer: `Sent automatically by ${APP_NAME}, a language learning app.`,
  },
};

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

function toBase64Lines(content: string | Buffer): string {
  return Buffer.from(content as string)
    .toString("base64")
    .replace(/.{1,76}/g, "$&\r\n")
    .trimEnd();
}

function buildText(input: ResetCodeEmailInput): string {
  const copy = COPY[input.language];
  return [
    copy.title,
    copy.intro(input.recipientName),
    input.code,
    copy.expiry(input.expiresInMinutes),
    copy.ignore,
    copy.footer,
  ].join("\n\n");
}

function buildHtml(input: ResetCodeEmailInput, logoId: string): string {
  const copy = COPY[input.language];
  const code = escapeHtml(input.code);
  return [
    "<!DOCTYPE html>",
    `<html lang="${input.language}"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width"></head>`,
    `<body style="margin:0;padding:24px 12px;background:#EFF5FC;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#14233A;">`,
    '<div style="max-width:440px;margin:0 auto;">',
    '<div style="background:#FFFFFF;border:1px solid #D8E5F4;border-radius:20px;padding:28px;">',
    '<table role="presentation" cellpadding="0" cellspacing="0" style="margin-bottom:24px;"><tr>',
    `<td><img src="cid:${logoId}" width="44" height="44" alt="" style="display:block;border:0;"></td>`,
    `<td style="padding-left:12px;font-size:20px;font-weight:700;color:#0E6FD8;">${APP_NAME}</td>`,
    "</tr></table>",
    `<h1 style="margin:0 0 8px;font-size:22px;font-weight:700;">${copy.title}</h1>`,
    `<p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#44546A;">${copy.intro(escapeHtml(input.recipientName))}</p>`,
    `<div style="background:#E8F3FF;border-radius:14px;padding:18px 8px;text-align:center;font-size:34px;font-weight:700;letter-spacing:4px;color:#0B4F9E;"><span style="margin-right:12px;">${code.slice(0, 3)}</span><span>${code.slice(3)}</span></div>`,
    `<p style="margin:20px 0 0;font-size:14px;line-height:1.6;color:#44546A;">${copy.expiry(input.expiresInMinutes)}</p>`,
    `<p style="margin:8px 0 0;font-size:14px;line-height:1.6;color:#44546A;">${copy.ignore}</p>`,
    "</div>",
    `<p style="margin:16px 0 0;text-align:center;font-size:12px;color:#66768C;">${copy.footer}</p>`,
    "</div></body></html>",
  ].join("");
}

/** The whole message, ready for SMTP. `from` may be a bare address. */
export function buildResetCodeEmail(
  input: ResetCodeEmailInput,
  from: string,
): string {
  const id = crypto.randomUUID();
  const address = /<([^>]+)>/.exec(from)?.[1] ?? from;
  const domain = address.split("@")[1] ?? "localhost";
  const logoId = `logo-${id}@${domain}`;
  const alternative = `alternative-${id}`;
  const related = `related-${id}`;

  return [
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: <${id}@${domain}>`,
    `From: ${from.includes("<") ? from : `${APP_NAME} <${from}>`}`,
    `To: ${input.to}`,
    `Subject: ${encodeMimeHeader(COPY[input.language].subject(input.code))}`,
    "Auto-Submitted: auto-generated",
    "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${alternative}"`,
    "",
    `--${alternative}`,
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    toBase64Lines(buildText(input)),
    `--${alternative}`,
    `Content-Type: multipart/related; boundary="${related}"`,
    "",
    `--${related}`,
    'Content-Type: text/html; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    toBase64Lines(buildHtml(input, logoId)),
    `--${related}`,
    "Content-Type: image/png",
    "Content-Transfer-Encoding: base64",
    `Content-ID: <${logoId}>`,
    'Content-Disposition: inline; filename="mizuchi.png"',
    "",
    toBase64Lines(LOGO),
    `--${related}--`,
    `--${alternative}--`,
  ].join("\r\n");
}
