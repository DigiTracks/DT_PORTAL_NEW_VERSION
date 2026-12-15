import SourceCraftExplorer from "./SourceCraftExplorer";
import ErrorBoundary from "./ErrorBoundary";

export default function SourceCraftExplorerWithBoundary(props: React.ComponentProps<typeof SourceCraftExplorer>) {
  return (
    <ErrorBoundary
      fallback={
        <div className="sourcecraft-explorer sourcecraft-explorer--error" role="alert">
          <div className="shell">
            <p className="t-label">SourceCraft Explorer</p>
            <h1>Explorer unavailable</h1>
            <p>The interactive explorer could not load. Please refresh the page or try again later.</p>
            <p>The public routes remain accessible via the navigation above.</p>
          </div>
        </div>
      }
    >
      <SourceCraftExplorer {...props} />
    </ErrorBoundary>
  );
}