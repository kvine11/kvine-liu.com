/**
 * The list view's stacking context: the sky and grain layers underneath,
 * parchment panels on top. The 3D world has its own scene (src/world/), so nothing else joins
 * this. Fixed rather than absolute, so the page scrolls over the grain
 * instead of dragging it along.
 */
export default function Ground({ children }) {
  return (
    <div className="relative isolate">
      <div aria-hidden="true" className="sky pointer-events-none fixed inset-0 z-0" />
      <div
        aria-hidden="true"
        className="ground-grain pointer-events-none fixed inset-0 z-0"
      />
      {/* The gutter keeps a strip of sky beside every panel, phones included. */}
      <div className="relative z-10 px-3 py-6 md:px-6">{children}</div>
    </div>
  );
}
