export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="auth-page">
      <div className="auth-art">
        <div className="auth-art-copy">
          <span className="eyebrow light">ROOTED IN YOUR COMMUNITY</span>
          <h1>
            Good work
            <br />
            starts with
            <br />
            <em>good tools.</em>
          </h1>
          <p>Find the right equipment for your fields and keep your season moving.</p>
        </div>
        <div className="field-lines" aria-hidden="true" />
      </div>
      <div className="auth-panel">{children}</div>
    </main>
  );
}
