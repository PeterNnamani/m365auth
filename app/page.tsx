import SignInPanel from "./signin-panel";

const errors: Record<string, string> = {
  authentication: "Sign-in was cancelled or could not be completed. Please try again.",
  configuration: "Sign-in is temporarily unavailable. Please contact your administrator.",
  session: "Your session has ended. Please sign in again.",
  rate: "Too many sign-in attempts. Please wait a moment and try again.",
};

export default async function LandingPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <main className="login-page">
      <div className="login-background" aria-hidden="true" />
      <div className="login-content">
        <SignInPanel errorMessage={error ? errors[error] : undefined} />
      </div>
      <footer className="login-footer">
        <a href="https://www.microsoft.com/servicesagreement" rel="noreferrer">Terms of use</a>
        <a href="https://privacy.microsoft.com/" rel="noreferrer">Privacy &amp; cookies</a>
        <span aria-hidden="true">···</span>
      </footer>
    </main>
  );
}
