const required = (name: string): string => {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
};

export function getConfig() {
  const baseUrl = new URL(required("APP_BASE_URL"));
  if (
    baseUrl.pathname !== "/" ||
    baseUrl.search ||
    baseUrl.hash ||
    (baseUrl.protocol !== "https:" && baseUrl.hostname !== "localhost")
  ) {
    throw new Error("APP_BASE_URL must be an HTTPS origin (HTTP is allowed on localhost).");
  }

  const tenantId = required("MICROSOFT_TENANT_ID");
  if (!/^[a-zA-Z0-9.-]+$/.test(tenantId)) {
    throw new Error("MICROSOFT_TENANT_ID contains invalid characters.");
  }

  const sessionSecret = required("APP_SESSION_SECRET");
  if (sessionSecret.length < 32) {
    throw new Error("APP_SESSION_SECRET must be at least 32 characters.");
  }

  return {
    baseUrl,
    clientId: required("MICROSOFT_CLIENT_ID"),
    clientSecret: required("MICROSOFT_CLIENT_SECRET"),
    tenantId,
    sessionSecret,
    secureCookies: baseUrl.protocol === "https:",
  };
}

export const callbackPath = "/api/auth/callback";
export const callbackUrl = (baseUrl: URL) =>
  new URL(callbackPath, baseUrl).toString();
