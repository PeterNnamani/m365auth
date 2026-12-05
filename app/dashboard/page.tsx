import Link from "next/link";
import { redirect } from "next/navigation";
import { readSession } from "@/lib/cookies";

export default async function DashboardPage() {
  const session = await readSession();
  if (!session) redirect("/?error=session");

  return (
    <main className="page-shell dashboard-shell">
      <header className="topbar">
        <Link className="wordmark" href="/dashboard" aria-label="Office365AuthSecure">
          <span className="brand-mark" aria-hidden="true">O</span>
          <span>Office365AuthSecure</span>
        </Link>
        <form action="/api/auth/logout" method="post">
          <input type="hidden" name="csrf" value={session.csrfToken} />
          <button className="logout-button" type="submit">Sign out</button>
        </form>
      </header>
      <section className="dashboard-card">
        <span className="card-kicker">Your workspace</span>
        <h1>Identity verified.</h1>
        <p className="intro">
          Microsoft confirmed your identity for this application. This does not
          give the application access to your Microsoft account data.
        </p>
        <div className="dashboard-status">
          <span className="security-check" aria-hidden="true">✓</span>
          <span>Signed-in application session active</span>
        </div>
      </section>
    </main>
  );
}
