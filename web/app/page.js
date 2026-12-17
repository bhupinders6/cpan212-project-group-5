import Link from "next/link";

export default function HomePage() {
  return (
    <main
      className="page-shell"
      style={{
        maxWidth: "960px",
        margin: "60px auto",
        textAlign: "center"
      }}
    >
      <header
        className="page-header"
        style={{
          justifyContent: "center",
          textAlign: "center",
          marginBottom: "30px"
        }}
      >
        <div>
          <p className="eyebrow">PERSONAL FINANCE</p>
          <h1>Remittance Tracker</h1>
          <p className="subtitle">
            Track monthly budgets, monitor remittance spending, and manage your account.
          </p>
        </div>
      </header>

      <section className="summary-grid">
        <article className="summary-card" style={{ textAlign: "center" }}>
          <span>Budgets</span>
          <strong>Monthly limits &amp; balance</strong>
          <small>Set monthly caps and watch remaining funds.</small>
          <div style={{ marginTop: "12px" }}>
            <Link href="/budgets" className="button button-primary">
              Go to Budgets Dashboard
            </Link>
          </div>
        </article>

        <article className="summary-card" style={{ textAlign: "center" }}>
          <span>Remittances</span>
          <strong>Transfers &amp; currency</strong>
          <small>Log transfers and check conversion rates.</small>
          <div style={{ marginTop: "12px" }}>
            <Link href="/remittances" className="button button-primary">
              Go to Remittances
            </Link>
          </div>
        </article>

        <article className="summary-card" style={{ textAlign: "center" }}>
          <span>Client Access</span>
          <strong>Sign in or create account</strong>
          <small>Access saved budgets and remittance records.</small>
          <div
            style={{
              display: "flex",
              gap: "8px",
              flexWrap: "wrap",
              justifyContent: "center",
              marginTop: "12px"
            }}
          >
            <Link href="/clients/login" className="button">
              Client Login
            </Link>
            <Link href="/clients/register" className="button">
              Register a Client
            </Link>
          </div>
          
        </article>
      </section>
    </main>
    
  );
}