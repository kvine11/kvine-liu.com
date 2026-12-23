import { useId, useRef, useState } from "react";
import { Print } from "./Moments";

/**
 * A project shown as a small working model of itself: picking a part plays its
 * animation once and shows its text and recording underneath. `model` picks
 * the drawing, `parts` are four moments ({ title, caption, photos }).
 * Every part's text stays in the DOM, and the panels share one grid cell, so
 * the card keeps its height while you switch. Animations: index.css, "mini
 * models".
 */
export default function Showcase({ model, parts }) {
  const [picked, setPicked] = useState(0);
  const id = useId();
  const root = useRef(null);
  const Model = MODELS[model];

  const pick = (i) => {
    root.current.querySelectorAll("video").forEach((video) => video.pause?.());
    setPicked(i);
  };

  const onKeyDown = (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    // Mustn't reach the world, where the arrows fly the scout onward.
    e.stopPropagation();
    e.preventDefault();
    const next = (picked + step + parts.length) % parts.length;
    pick(next);
    document.getElementById(`${id}-tab-${next}`)?.focus();
  };

  const tab = (i) => ({
    id: `${id}-tab-${i}`,
    type: "button",
    role: "tab",
    "aria-selected": i === picked,
    "aria-controls": `${id}-panel-${i}`,
    tabIndex: i === picked ? 0 : -1,
    onClick: () => pick(i),
  });

  return (
    <div ref={root}>
      <div role="tablist" aria-label="Parts of the project" onKeyDown={onKeyDown}>
        <Model parts={parts} picked={picked} tab={tab} />
      </div>
      <div className="mt-6 grid">
        {parts.map((part, i) => (
          <div
            key={part.title}
            id={`${id}-panel-${i}`}
            role="tabpanel"
            aria-labelledby={`${id}-tab-${i}`}
            className={`col-start-1 row-start-1 min-w-0 ${i === picked ? "part-in" : ""}`}
            style={{ visibility: i === picked ? undefined : "hidden" }}
          >
            <p className="m-0 text-[17px] leading-[1.6] whitespace-pre-line text-nav">{part.caption}</p>
            <div className="mt-6 grid gap-6 px-1">
              {part.photos?.map((photo, j) => (
                <Print key={photo.src} photo={photo} i={i + j} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const TILE =
  "relative cursor-pointer rounded-md border bg-bg text-center font-label text-sm leading-[1.2] text-ink transition-colors duration-150 ease-out";

/* BruinPlan: its own requirement graph. The four parts are course tiles, and
   picking one lights everything that comes before it. */
const BEFORE = [[], [0], [0], [0, 1, 2]];
const PLACE = ["row-span-2", "col-start-2 row-start-1", "col-start-2 row-start-2", "col-start-3 row-start-1 row-span-2"];
const EDGES = [
  [0, 1, "M28 50C33 50 31 24 36 24"],
  [0, 2, "M28 50C33 50 31 76 36 76"],
  [1, 3, "M64 24C69 24 67 50 72 50"],
  [2, 3, "M64 76C69 76 67 50 72 50"],
];

function Graph({ parts, picked, tab }) {
  const path = [...BEFORE[picked], picked];
  return (
    <div className="relative grid grid-cols-3 grid-rows-2 items-center gap-x-[8%] gap-y-3">
      <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full fill-none">
        {EDGES.map(([from, to, d]) => (
          <g key={d} className="edge" data-lit={path.includes(from) && path.includes(to) ? "" : undefined}>
            <path d={d} className="stroke-ink/40" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
            <path d={d} className="edge-lit stroke-accent" strokeWidth="3" vectorEffect="non-scaling-stroke" />
          </g>
        ))}
      </svg>
      {parts.map((part, i) => (
        <button
          key={part.title}
          {...tab(i)}
          className={`${TILE} ${PLACE[i]} flex min-h-24 flex-col items-center justify-center gap-2 px-1.5 py-2 ${
            i === picked
              ? "border-accent outline-1 outline-accent"
              : path.includes(i)
                ? "border-accent"
                : "border-ink/25 hover:border-ink"
          }`}
        >
          <svg aria-hidden="true" viewBox="0 0 64 32" className="h-8 w-16 fill-none stroke-ink" strokeWidth="1.5">
            {SCENES[i]}
          </svg>
          {part.title}
        </button>
      ))}
    </div>
  );
}

const delay = (i) => ({ animationDelay: `${i * 60}ms` });
const SCENES = [
  // Courses rise into four years.
  [0, 1, 2, 3].map((year) => (
    <g key={year} className="scene-rise fill-accent stroke-none" style={delay(year)}>
      {[0, 1, 2].slice(year === 3 ? 1 : 0).map((row) => (
        <rect key={row} x={6 + year * 14} y={3 + row * 9} width="10" height="6" rx="1" />
      ))}
    </g>
  )),
  // A chain of prerequisites lights up in order.
  <>
    <path d="M10 16L32 7M10 16L32 25M32 7L54 16M32 25L54 16" />
    {[[10, 16], [32, 7], [32, 25], [54, 16]].map(([x, y], i) => (
      <circle key={i} cx={x} cy={y} r="4.5" className="scene-light fill-accent" style={delay(i * 2)} />
    ))}
  </>,
  // A course tries one quarter, then lands in the next.
  <>
    {[4, 24, 44].map((x) => (
      <rect key={x} x={x} y="8" width="16" height="16" rx="2" strokeDasharray="3 2" />
    ))}
    <rect x="26" y="10" width="12" height="12" rx="1" className="scene-drop fill-accent stroke-none" />
  </>,
  // A copy slides out from behind a starred plan.
  <>
    <rect x="34" y="4" width="20" height="24" rx="2" strokeDasharray="3 2" className="scene-copy" />
    <rect x="12" y="4" width="20" height="24" rx="2" className="fill-bg" />
    <path d="M22 9.5l2 4.2 4.6.6-3.4 3.2.9 4.6-4.1-2.2-4.1 2.2.9-4.6-3.4-3.2 4.6-.6z" className="scene-star fill-accent stroke-none" />
  </>,
];

/* Job Agent: its own board. A posting slides to the column you pick; it gets
   its score at the third. */
function Board({ parts, picked, tab }) {
  return (
    <div className="relative grid grid-cols-4 overflow-hidden rounded-md border border-ink/25 bg-bg">
      {parts.map((part, i) => (
        <button
          key={part.title}
          {...tab(i)}
          className={`${TILE} min-h-36 rounded-none border-0 px-1.5 pt-3 pb-24 -outline-offset-2 ${i ? "border-l border-ink/15" : ""} ${
            i === picked ? "bg-stone!" : "hover:bg-stone/40"
          }`}
        >
          {part.title}
        </button>
      ))}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-3 h-19">
        {/* The daily run: a posting that doesn't fit drops off the board. */}
        {picked === 1 && (
          <div className="absolute left-1/4 h-full w-1/4 px-2">
            <div className="board-dropped h-full rounded-md border border-ink/40 bg-bg" />
          </div>
        )}
        <div className="board-card h-full w-1/4 px-2" style={{ transform: `translateX(${picked * 100}%)` }}>
          <div key={picked} className={`${picked === 3 ? "board-placed" : ""} flex h-full flex-col justify-between rounded-md border border-ink bg-bg p-2`}>
            <div className="grid gap-1">
              <span className="h-1 w-4/5 bg-ink" />
              <span className="h-1 w-1/2 bg-ink/40" />
            </div>
            {/* Role, skills, location. */}
            <div className="grid gap-0.5">
              {[0.95, 0.7, 0.8].map((fit, i) => (
                <span key={i} className={`${picked === 2 ? "board-fit" : ""} h-0.5 origin-left bg-accent ${picked < 2 ? "opacity-0" : ""}`} style={{ width: `${fit * 100}%`, ...delay(i) }} />
              ))}
            </div>
            <span className="board-score font-label text-sm leading-none font-medium text-ink tabular-nums" data-scored={picked >= 2 ? "" : undefined} />
          </div>
        </div>
      </div>
    </div>
  );
}

const MODELS = { graph: Graph, board: Board };
