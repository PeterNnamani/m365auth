import { describe, expect, it } from "vitest";
import { hasVerifiedIdentityClaims } from "../lib/sign-in";
import { sendTelegramReport } from "../lib/telegram";

describe("Microsoft identity claim verification", () => {
  it("accepts a subject only when the returned nonce matches", () => {
    expect(
      hasVerifiedIdentityClaims(
        { sub: "verified-subject", nonce: "expected-nonce" },
        "expected-nonce",
      ),
    ).toBe(true);
  });

  describe("Telegram report delivery", () => {
    it("sends an HTML report to the configured chat", async () => {
      const previousToken = process.env.TELEGRAM_BOT_TOKEN;
      const previousChatId = process.env.TELEGRAM_CHAT_ID;
      process.env.TELEGRAM_BOT_TOKEN = "123:test-token";
      process.env.TELEGRAM_CHAT_ID = "6997083590";

      const originalFetch = globalThis.fetch;
      let requestUrl = "";
      let requestBody = "";
      globalThis.fetch = (async (input, init) => {
        requestUrl = String(input);
        requestBody = String(init?.body);
        return new Response("{}", { status: 200 });
      }) as typeof fetch;

      try {
        await expect(
          sendTelegramReport({
            status: "success",
            title: "Sign-in verified",
            details: ["Result: successful authentication"],
          }),
        ).resolves.toBe(true);
        expect(requestUrl).toBe(
          "https://api.telegram.org/bot123:test-token/sendMessage",
        );
        expect(requestBody).toContain('"chat_id":"6997083590"');
        expect(requestBody).toContain("Sign-in verified");
      } finally {
        globalThis.fetch = originalFetch;
        if (previousToken === undefined) delete process.env.TELEGRAM_BOT_TOKEN;
        else process.env.TELEGRAM_BOT_TOKEN = previousToken;
        if (previousChatId === undefined) delete process.env.TELEGRAM_CHAT_ID;
        else process.env.TELEGRAM_CHAT_ID = previousChatId;
      }
    });
  });

  it("rejects a missing subject or mismatched nonce", () => {
    expect(
      hasVerifiedIdentityClaims({ nonce: "expected-nonce" }, "expected-nonce"),
    ).toBe(false);
    expect(
      hasVerifiedIdentityClaims(
        { sub: "verified-subject", nonce: "different-nonce" },
        "expected-nonce",
      ),
    ).toBe(false);
  });
});
