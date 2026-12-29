import { describe, expect, it } from "vitest";
import { buildResetCodeEmail } from "./reset-code-email.js";

const input = {
  to: "learner@example.com",
  recipientName: "Tài <b>",
  code: "482913",
  expiresInMinutes: 15,
  language: "vi" as const,
};

/** The decoded body of the first part with this content type. */
function part(email: string, type: string): Buffer {
  const start = email.indexOf(`Content-Type: ${type}`);
  if (start < 0) throw new Error(`No ${type} part`);
  const bodyStart = email.indexOf("\r\n\r\n", start) + 4;
  const bodyEnd = email.indexOf("\r\n--", bodyStart);
  return Buffer.from(email.slice(bodyStart, bodyEnd), "base64");
}

function subject(email: string): string {
  const encoded = [...email.matchAll(/=\?UTF-8\?B\?([^?]+)\?=/g)];
  return Buffer.concat(
    encoded.map(([, text]) => Buffer.from(text, "base64")),
  ).toString("utf8");
}

describe("buildResetCodeEmail", () => {
  it("comes from Mizuchi, with the code in the subject", () => {
    const email = buildResetCodeEmail(input, "app@example.com");

    expect(email).toContain("From: Mizuchi <app@example.com>\r\n");
    expect(subject(email)).toBe("482913 là mã đặt lại mật khẩu Mizuchi");
  });

  it("keeps a sender name set on the server", () => {
    const email = buildResetCodeEmail(input, "Dev <dev@example.com>");

    expect(email).toContain("From: Dev <dev@example.com>\r\n");
  });

  it("says the same in plain text and HTML", () => {
    const email = buildResetCodeEmail(input, "app@example.com");
    const text = part(email, "text/plain").toString("utf8");
    const html = part(email, "text/html").toString("utf8");

    expect(text).toContain("482913");
    expect(text).toContain("15 phút");
    expect(html).toContain("15 phút");
    expect(html).toContain("Tài &lt;b&gt;");
    expect(html).not.toContain("Tài <b>");
    // Copying the code must not pick up a space between the two halves
    expect(html.replace(/<[^>]+>/g, "")).toContain("482913");
  });

  it("writes in English when the app is in English", () => {
    const email = buildResetCodeEmail(
      { ...input, language: "en" },
      "app@example.com",
    );

    expect(subject(email)).toBe("482913 is your Mizuchi password reset code");
    expect(part(email, "text/plain").toString("utf8")).toContain("15 minutes");
    expect(part(email, "text/html").toString("utf8")).toContain('lang="en"');
  });

  it("links the logo instead of attaching it", () => {
    const email = buildResetCodeEmail(input, "app@example.com");
    const html = part(email, "text/html").toString("utf8");

    expect(html).toMatch(/<img src="https:\/\/[^"]+\/mail-logo\.png"/);
    expect(html).not.toContain("cid:");
    expect(email).not.toContain("Content-Type: image/");
  });
});
