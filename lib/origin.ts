import { getConfig } from "./config";

export function hasTrustedOrigin(request: Request) {
  const origin = request.headers.get("origin");
  return origin === getConfig().baseUrl.origin;
}
