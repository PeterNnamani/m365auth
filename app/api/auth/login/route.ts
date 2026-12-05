import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { getConfig } from "@/lib/config";
import { setOAuthCookie } from "@/lib/cookies";
import { clientAddress, isRateLimited } from "@/lib/rate-limit";
import { getMsalClient, getRedirectUri, scopes } from "@/lib/msal";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const result = readConfiguration();
  if ("response" in result) {
    return result.response;
  }

  if (isLoginRateLimited(request)) {
    return rateLimitedResponse(result.config.baseUrl, 307);
  }

  return startMicrosoftSignIn(undefined, 307, result.config.baseUrl);
}

export async function POST(request: Request) {
  const result = readConfiguration();
  if ("response" in result) {
    return result.response;
  }

  if (isLoginRateLimited(request)) {
    return rateLimitedResponse(result.config.baseUrl, 303);
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return new NextResponse("Invalid sign-in request.", { status: 400 });
  }

  const submittedHint = formData.get("login_hint");
  if (
    typeof submittedHint !== "string" ||
    submittedHint.length > 256 ||
    /[\u0000-\u001f\u007f]/.test(submittedHint)
  ) {
    return NextResponse.redirect(
      new URL("/?error=authentication", getConfig().baseUrl),
      303,
    );
  }

  return startMicrosoftSignIn(
    submittedHint.trim() || undefined,
    303,
    result.config.baseUrl,
  );
}

function readConfiguration():
  | { config: ReturnType<typeof getConfig> }
  | { response: NextResponse } {
  try {
    return { config: getConfig() };
  } catch (error) {
    console.error(
      "Microsoft authorization configuration failed:",
      error instanceof Error ? error.name : "UnknownError",
    );
    return {
      response: new NextResponse(
        "Sign-in is temporarily unavailable. Please contact your administrator.",
        { status: 503 },
      ),
    };
  }
}

function isLoginRateLimited(request: Request) {
  return isRateLimited(`login:${clientAddress(request)}`, 10, 60_000);
}

function rateLimitedResponse(baseUrl: URL, status: 303 | 307) {
  return NextResponse.redirect(
    new URL("/?error=rate", baseUrl),
    status,
  );
}

async function startMicrosoftSignIn(
  loginHint: string | undefined,
  status: 303 | 307,
  baseUrl: URL,
) {
  try {
    const state = randomBytes(32).toString("base64url");
    const nonce = randomBytes(32).toString("base64url");
    const verifier = randomBytes(32).toString("base64url");
    const codeChallenge = createCodeChallenge(verifier);
    const authUrl = await getMsalClient().getAuthCodeUrl({
      scopes,
      redirectUri: getRedirectUri(),
      state,
      nonce,
      codeChallenge,
      codeChallengeMethod: "S256",
      prompt: "select_account",
      ...(loginHint ? { loginHint } : {}),
    });

    await setOAuthCookie({ state, nonce, verifier, createdAt: Date.now() });
    return NextResponse.redirect(authUrl, status);
  } catch (error) {
    console.error(
      "Microsoft authorization setup failed:",
      error instanceof Error ? error.name : "UnknownError",
    );
    return NextResponse.redirect(
      new URL("/?error=configuration", baseUrl),
      status,
    );
  }
}

function createCodeChallenge(verifier: string) {
  return createHash("sha256")
    .update(verifier)
    .digest("base64url");
}
