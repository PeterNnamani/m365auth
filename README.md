# Office365AuthSecure

An independent Next.js demo of Microsoft identity verification for an application.
It redirects users to Microsoft's sign-in page and establishes a short-lived,
encrypted application session after validating the OAuth state, PKCE response,
and OpenID Connect nonce.

This project is not made by or affiliated with Microsoft, and signing in here
does not make a Microsoft account more secure or grant access to its mailbox,
files, or other Microsoft 365 data. The app requests only the `openid` and
`profile` identity scopes; it does not request Microsoft Graph permissions.
Microsoft hosts the sign-in page, so this app does not collect the user's
Microsoft password. The account identifier entered here is forwarded to
Microsoft as an OAuth `login_hint` and is not stored by the app.

## Requirements

- Node.js 20.9 or later and npm
- A Microsoft Entra app registration configured as a **Web** platform

## Microsoft Entra setup

1. In the [Microsoft Entra admin center](https://entra.microsoft.com/), create
   an app registration. Choose the supported account types for your intended
   users.
2. Under **Authentication**, add a **Web** redirect URI:
   `http://localhost:3000/api/auth/callback` for local development. The URI
   must match `APP_BASE_URL` plus `/api/auth/callback`.
3. Under **Certificates & secrets**, create a client secret. Store its value
   as `MICROSOFT_CLIENT_SECRET` in the server environment and never commit it.
4. Set `MICROSOFT_CLIENT_ID` to the Application (client) ID and
   `MICROSOFT_TENANT_ID` to the Directory (tenant) ID or supported audience
   alias (`common`, `organizations`, or `consumers`) that matches your
   registration.

## Environment

Copy `.env.example` to `.env.local`, then fill in the values:

| Variable | Purpose |
| --- | --- |
| `APP_BASE_URL` | App origin without a path; HTTPS outside localhost |
| `MICROSOFT_CLIENT_ID` | Entra application client ID |
| `MICROSOFT_CLIENT_SECRET` | Server-only Entra client secret |
| `MICROSOFT_TENANT_ID` | Entra tenant ID or supported audience alias |
| `APP_SESSION_SECRET` | Random secret of at least 32 characters for encrypted cookies |
| `TELEGRAM_BOT_TOKEN` | Server-only Telegram bot token used for sign-in reports |
| `TELEGRAM_CHAT_ID` | Telegram user or chat ID that receives sign-in reports |

Generate a session secret with:

```powershell
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

Do not expose server variables with `NEXT_PUBLIC_` prefixes.

## Local development

```powershell
npm install
Copy-Item .env.example .env.local
# Set the values in .env.local
npm run dev
```

Open `http://localhost:3000`. Register that exact callback URL in Entra. Use
HTTPS in production; session and OAuth cookies are `HttpOnly`, `SameSite=Lax`,
and `Secure` for HTTPS deployments.

## Deployment

Configure all environment variables in the hosting provider's server-side
secret settings, set `APP_BASE_URL` to the canonical HTTPS origin, and register
the corresponding callback URL in Entra. The included IP rate limiter is
process-local; multi-instance deployments should enforce shared rate limits at
the hosting edge or API gateway.

## Tests and checks

```powershell
npm test
npm run typecheck
npm run lint
npm run build
```
