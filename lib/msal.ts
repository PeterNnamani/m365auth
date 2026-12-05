import { ConfidentialClientApplication } from "@azure/msal-node";
import { callbackUrl, getConfig } from "./config";

let client: ConfidentialClientApplication | undefined;

export function getMsalClient() {
  const config = getConfig();
  client ??= new ConfidentialClientApplication({
    auth: {
      clientId: config.clientId,
      authority: `https://login.microsoftonline.com/${config.tenantId}`,
      clientSecret: config.clientSecret,
    },
  });
  return client;
}

export function getRedirectUri() {
  const config = getConfig();
  return callbackUrl(config.baseUrl);
}

export const scopes = ["openid", "profile"];
