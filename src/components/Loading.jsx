// Covers the world until its first frame is drawn. Static (main bundle), so
// it shows while the world chunk is still downloading. The scout swings on a
// rope over rooftops that slide past: two CSS transform loops the compositor
// runs off the main thread, so they don't compete with the world loading, and
// all of it unmounts at the first frame. Our own scout; nothing from the show.
const INK = "#3e3535";
const CLOAK = "#35532f";
const ROOFS = ["#9a4a32", "#a85a3a", "#7f3b2b", "#b0653f"];
// x, width, wall height: contiguous from 0 to 288, so two copies tile seamlessly.
const HOUSES = [
  [0, 40, 30], [40, 30, 44], [70, 46, 24], [116, 26, 52],
  [142, 44, 34], [186, 34, 42], [220, 40, 26], [260, 28, 38],
];

function Skyline() {
  return (
    <svg viewBox="0 0 288 88" className="h-22 w-72 shrink-0">
      {HOUSES.map(([x, w, h], i) => {
        const top = 88 - h;
        return (
          <g key={x} stroke={INK} strokeWidth="1.5" strokeLinejoin="round">
            <rect x={x} y={top} width={w} height={h} fill="#d5c6b1" />
            <path d={`M${x - 2} ${top}L${x + w / 2} ${top - w * 0.4}L${x + w + 2} ${top}z`} fill={ROOFS[i % ROOFS.length]} />
            <rect x={x + w / 2 - 3} y={top + 8} width="6" height="8" fill={INK} stroke="none" />
          </g>
        );
      })}
    </svg>
  );
}

function Scout() {
  return (
    <svg viewBox="0 0 24 40" className="h-14 w-8">
      <g stroke={INK} strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 0v9" fill="none" />
        <path d="M9 23l-2 9M14 23l3 8" fill="none" strokeWidth="2" />
        <path d="M7 12c3-2 7-2 9 0l1 12H6z" fill="#e6d5b0" />
        <path d="M7 12c-3 6-5 12-6 18 4 0 7-3 9-6l-1-12z" fill={CLOAK} />
        <circle cx="11" cy="9" r="4" fill="#f1cfae" />
        <path d="M7 9c0-3 2-5 4-5s4 2 4 5c-1-1-2.5-2-4-2s-3 1-4 2z" fill="#3a2a22" />
      </g>
    </svg>
  );
}

export default function Loading() {
  return (
    <div className="sky absolute inset-0 z-10 flex flex-col items-center justify-center gap-6">
      <div
        aria-hidden="true"
        className="relative h-44 w-72 overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_20%,#000_80%,transparent)]"
      >
        <div className="loading-skyline absolute bottom-0 left-0 flex">
          <Skyline />
          <Skyline />
        </div>
        <div className="loading-swing absolute top-0 left-1/2 flex flex-col items-center">
          <div className="h-16 w-px bg-ink" />
          <Scout />
        </div>
      </div>
      <p role="status" className="m-0 dispatch rounded-md bg-bg px-5 py-3 font-display text-xl text-ink">
        Loading the walls…
      </p>
    </div>
  );
}
