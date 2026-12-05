import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";
import { cookies } from "next/headers";
import { getConfig } from "./config";

export const OAUTH_COOKIE = "office365authsecure_oauth";
export const SESSION_COOKIE = "office365authsecure_session";
const OAUTH_MAX_AGE = 10 * 60;
const SESSION_MAX_AGE = 60 * 60;

function key() {
  return createHash("sha256").update(getConfig().sessionSecret).digest();
}

export function seal(value: unknown): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify(value), "utf8"),
    cipher.final(),
  ]);
  return [
    iv.toString("base64url"),
    cipher.getAuthTag().toString("base64url"),
    encrypted.toString("base64url"),
  ].join(".");
}

export function unseal<T>(value: string): T | null {
  try {
    const [ivPart, tagPart, encryptedPart, extra] = value.split(".");
    if (!ivPart || !tagPart || !encryptedPart || extra) return null;
    const decipher = createDecipheriv(
      "aes-256-gcm",
      key(),
      Buffer.from(ivPart, "base64url"),
    );
    decipher.setAuthTag(Buffer.from(tagPart, "base64url"));
    const plain = Buffer.concat([
      decipher.update(Buffer.from(encryptedPart, "base64url")),
      decipher.final(),
    ]).toString("utf8");
    return JSON.parse(plain) as T;
  } catch {
    return null;
  }
}

export interface OAuthTransaction {
  state: string;
  nonce: string;
  verifier: string;
  createdAt: number;
}

export interface AppSession {
  authenticatedAt: number;
  csrfToken: string;
}

export async function setOAuthCookie(transaction: OAuthTransaction) {
  const config = getConfig();
  (await cookies()).set(OAUTH_COOKIE, seal(transaction), {
    httpOnly: true,
    secure: config.secureCookies,
    sameSite: "lax",
    path: "/",
    maxAge: OAUTH_MAX_AGE,
  });
}

export async function readOAuthCookie() {
  const value = (await cookies()).get(OAUTH_COOKIE)?.value;
  return value ? unseal<OAuthTransaction>(value) : null;
}

export async function clearOAuthCookie() {
  (await cookies()).delete(OAUTH_COOKIE);
}

export async function readSession() {
  const value = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!value) return null;
  const session = unseal<AppSession>(value);
  if (
    !session ||
    !Number.isFinite(session.authenticatedAt) ||
    Date.now() - session.authenticatedAt > SESSION_MAX_AGE * 1000 ||
    typeof session.csrfToken !== "string"
  ) {
    return null;
  }
  return session;
}

export async function setSession(session: AppSession) {
  const config = getConfig();
  (await cookies()).set(SESSION_COOKIE, seal(session), {
    httpOnly: true,
    secure: config.secureCookies,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function clearSession() {
  (await cookies()).delete(SESSION_COOKIE);
}
