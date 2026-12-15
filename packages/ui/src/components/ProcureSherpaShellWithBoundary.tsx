import ProcureSherpaShell from "./ProcureSherpaShell";
import ErrorBoundary from "./ErrorBoundary";

export default function ProcureSherpaShellWithBoundary(props: React.ComponentProps<typeof ProcureSherpaShell>) {
  return (
    <ErrorBoundary
      fallback={
        <div className="sherpa-app sherpa-app--error" role="alert">
          <div className="sherpa-app__masthead">
            <div>
              <p className="t-label">ProcureSherpa / local-first workspace</p>
              <h1 id="sherpa-title">Make the next decision <em>clear.</em></h1>
            </div>
          </div>
          <section className="section section--ruled sherpa-about" aria-labelledby="sherpa-about-title">
            <div className="shell prose">
              <p className="t-label">Workspace unavailable</p>
              <h2 id="sherpa-about-title">The practice desk could not load.</h2>
              <p>Please refresh the page or try again later. The public guides remain accessible below.</p>
            </div>
          </section>
        </div>
      }
    >
      <ProcureSherpaShell {...props} />
    </ErrorBoundary>
  );
}