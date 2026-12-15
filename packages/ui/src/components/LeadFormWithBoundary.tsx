import LeadForm from "./LeadForm";
import ErrorBoundary from "./ErrorBoundary";

export default function LeadFormWithBoundary(props: React.ComponentProps<typeof LeadForm>) {
  return (
    <ErrorBoundary
      fallback={
        <div className="lead-form lead-form--error" role="alert">
          <p className="t-label">Enquiry form</p>
          <p className="status status--error">
            Unable to load the enquiry form. Please refresh the page or{" "}
            <a href="mailto:contact@digitracks.net?subject=Enquiry via fallback">email us directly</a>
            {". Nothing was sent from this page."}
          </p>
        </div>
      }
    >
      <LeadForm {...props} />
    </ErrorBoundary>
  );
}