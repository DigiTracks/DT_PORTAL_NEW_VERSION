/**
 * Public sales labels for internal catalogue statuses.
 * The internal status keeps the evidence register honest; the site presents
 * the same record in the confident language a buyer expects.
 */
const SALES_LABELS: Record<string, string> = {
  "Available": "Available",
  "Ready to Deploy": "Ready to deploy",
  "Production Ready": "Production ready",
  "Pre-launch / request only": "Pre-launch · request access",
  "Pre-launch / free access by request": "Pre-launch · free access by request",
  "Showcase demo / production evaluation": "Demo available",
  "Production evaluation / sample-data demonstration available": "Evaluation available",
  "Production evaluation / startup and schema verification required": "Evaluation; schema verification required",
  "Local workflow checks reported / production verification pending": "Local evaluation only",
  "Conditional controlled single-institution pilot": "Pilot by agreement",
  "Conditional pilot / safety and deployment evaluation required": "Pilot; evaluation required",
  "Public evaluation release / not production-hardened": "Public evaluation",
  "Public preview / release scope varies": "Public preview",
  "Public documentation / request implementation access": "Request implementation access",
  "Request access / implementation scope under evaluation": "Request access",
  "Vendor-stated / deployment assessment": "Deployment assessment required",
  "Portfolio / product-level readiness varies": "Readiness varies by product"
};

export function salesStatus(status: string): string {
  return SALES_LABELS[status] ?? status;
}

export function salesAvailability(availability: string): string {
  if (availability === "request-only") return "Request access";
  if (availability === "internal") return "Internal only";
  if (availability === "retired") return "Retired";
  if (availability === "unknown") return "Not confirmed";
  return "Available";
}
