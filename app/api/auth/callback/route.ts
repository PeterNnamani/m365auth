import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { callbackUrl, getConfig } from "@/lib/config";
import { clearOAuthCookie, setSession } from "@/lib/cookies";
import {
  AuthenticationCancelledError,
  InvalidOAuthStateError,
} from "@/lib/flow-errors";
import { getMsalClient, scopes } from "@/lib/msal";
import { hasVerifiedIdentityClaims } from "@/lib/sign-in";
import { readOAuthCookie } from "@/lib/cookies";
import { sendTelegramReport } from "@/lib/telegram";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const transaction = await readOAuthCookie();
  await clearOAuthCookie();

  try {
    if (url.searchParams.has("error")) {
      throw new AuthenticationCancelledError();
    }

    const state = url.searchParams.get("state");
    const code = url.searchParams.get("code");
    if (
      !transaction ||
      Date.now() - transaction.createdAt > 10 * 60 * 1000 ||
      !state ||
      state !== transaction.state ||
      !code
    ) {
      throw new InvalidOAuthStateError();
    }

    const tokenResult = await getMsalClient().acquireTokenByCode({
      code,
      scopes,
      redirectUri: callbackUrl(getConfig().baseUrl),
      codeVerifier: transaction.verifier,
    });
    if (!hasVerifiedIdentityClaims(tokenResult?.idTokenClaims, transaction.nonce)) {
      throw new Error("Microsoft did not return a verified identity.");
    }

    await setSession({
      authenticatedAt: Date.now(),
      csrfToken: randomBytes(32).toString("base64url"),
    });
    await sendTelegramReport({
      status: "success",
      title: "Microsoft sign-in verified",
      details: ["Result: successful authentication"],
    });
    return NextResponse.redirect(new URL("/dashboard", getConfig().baseUrl));
  } catch (error) {
    if (
      error instanceof AuthenticationCancelledError ||
      error instanceof InvalidOAuthStateError
    ) {
      await sendTelegramReport({
        status: "warning",
        title: "Microsoft sign-in not completed",
        details: [
          error instanceof AuthenticationCancelledError
            ? "Result: cancelled by user"
            : "Result: invalid or expired callback",
        ],
      });
      return NextResponse.redirect(
        new URL("/?error=authentication", getConfig().baseUrl),
      );
    }
    console.error(
      "Microsoft callback failed:",
      error instanceof Error ? error.name : "UnknownError",
    );
    await sendTelegramReport({
      status: "error",
      title: "Microsoft sign-in failed",
      details: ["Result: callback verification error"],
    });
    return NextResponse.redirect(
      new URL("/?error=authentication", getConfig().baseUrl),
    );
  }
}
