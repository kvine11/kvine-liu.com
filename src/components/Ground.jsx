/**
 * The list view's stacking context. The map behind it (TownMap, fixed, below
 * everything at -z-10) comes with Descent; parchment cards sit on top. The 3D
 * world has its own scene (src/world/), so nothing else joins this.
 */
export default function Ground({ children }) {
  return (
    <div className="relative isolate overflow-x-clip">
      {/* The gutter keeps a strip of map beside every card, phones included. */}
      <div className="relative z-10 px-3 pt-6 md:px-6">{children}</div>
    </div>
  );
}
