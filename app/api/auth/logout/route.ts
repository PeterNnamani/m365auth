import { NextResponse } from "next/server";
import { clearSession, readSession } from "@/lib/cookies";
import { getConfig } from "@/lib/config";
import { hasTrustedOrigin } from "@/lib/origin";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const config = getConfig();
  const session = await readSession();
  if (!session || !hasTrustedOrigin(request)) {
    return new NextResponse("Forbidden", { status: 403 });
  }
  const form = await request.formData();
  if (form.get("csrf") !== session.csrfToken) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  await clearSession();
  const logoutUrl = new URL(
    `https://login.microsoftonline.com/${config.tenantId}/oauth2/v2.0/logout`,
  );
  logoutUrl.searchParams.set(
    "post_logout_redirect_uri",
    new URL("/", config.baseUrl).toString(),
  );
  return NextResponse.redirect(logoutUrl, { status: 303 });
}
