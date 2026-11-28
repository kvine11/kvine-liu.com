// Design directions under evaluation on test-ux. `?v=<key>` picks one;
// anything else renders the current site.
export const VARIANTS = ["refined", "telemetry", "drafting"];

export function pickVariant(search) {
  const v = new URLSearchParams(search).get("v");
  return VARIANTS.includes(v) ? v : "current";
}
