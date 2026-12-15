import ProductCatalogue from "./ProductCatalogue";
import ErrorBoundary from "./ErrorBoundary";

export default function ProductCatalogueWithBoundary(props: React.ComponentProps<typeof ProductCatalogue>) {
  return (
    <ErrorBoundary
      fallback={
        <div className="product-catalogue product-catalogue--error">
          <section className="catalogue-hero" aria-labelledby="catalogue-title">
            <div className="shell catalogue-hero__grid">
              <div className="catalogue-hero__copy">
                <p className="t-label"><span className="signal-dot" aria-hidden="true"></span>The Digi Tracks product atlas</p>
                <h1 id="catalogue-title">Find your<br /><em>next system.</em></h1>
                <p className="catalogue-hero__lede">Unable to load the catalogue. Please refresh the page or try again later.</p>
                <div className="button-row">
                  <a className="button button--primary" href="#catalogue" onClick={() => window.location.reload()}>Reload catalogue</a>
                  <a className="button button--secondary" href={props.contactHref}>Start a conversation</a>
                </div>
              </div>
            </div>
          </section>
        </div>
      }
    >
      <ProductCatalogue {...props} />
    </ErrorBoundary>
  );
}