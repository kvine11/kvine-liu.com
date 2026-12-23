import { THEMES } from "../world/themes";

// Outlines, as an anime background paints them: one warm near-black.
export const INK = "#2e2621";
const BRASS = "#d9a640";
const PAPER = "#f3e6c8";

const line = { fill: "none", stroke: INK, strokeWidth: 1.1, strokeLinecap: "round", strokeLinejoin: "round" };
const solid = (fill) => ({ fill, stroke: INK, strokeWidth: 1, strokeLinejoin: "round" });

/**
 * Each landmark's emblem, drawn from its set piece in the world
 * (scripts/world-models.py), seen from a cartoon three-quarter view. About
 * 20 units across, centred on 0. Our own drawing: no logos, no lettering.
 */
export const ICONS = {
  // Still being built: scaffolding, half a wall, a treadwheel crane.
  probatai: (c) => (
    <>
      <path d="M-9 7h10V-1h-4v-3h-6z" {...solid("#d8c7a4")} />
      <path d="M-9 1h10M-6 -4v11M-2 -1v8" {...line} strokeWidth="0.8" />
      <path d="M4 7V-8M4 -8l6 3M4 -8l-4 3" {...line} />
      <path d="M10 -5v5" {...line} strokeWidth="0.7" />
      <circle cx="4" cy="4" r="3.6" {...solid(c)} />
      <path d="M4 0.4v7.2M0.4 4h7.2" {...line} strokeWidth="0.7" />
    </>
  ),
  // A glider on its launch rail.
  "rove-miles": (c) => (
    <>
      <path d="M-10 7l20 -5" {...line} strokeWidth="1.6" />
      <path d="M-9 -2c6 -3 12 -3 18 0c-6 1 -12 1 -18 0z" {...solid(PAPER)} />
      <path d="M-1 -6l2 0l1 9l-4 0z" {...solid(c)} />
      <path d="M-1.5 3l3 0l-1.5 3z" {...solid(c)} />
    </>
  ),
  // The team's robot: a chassis in red bumpers, four wheels.
  "frc-programming": (c) => (
    <>
      <rect x="-8" y="-6" width="16" height="13" rx="1.5" {...solid(c)} />
      <rect x="-5" y="-3" width="10" height="7" {...solid("#5a5d60")} />
      <path d="M-3 0.5h6M0 -2.5v6" {...line} stroke="#d9d9d4" strokeWidth="0.8" />
      {[-9.5, 8].map((x) => [-5, 3.5].map((y) => <rect key={`${x}${y}`} x={x} y={y} width="1.6" height="3.4" fill={INK} />))}
    </>
  ),
  // A degree audit the size of a door, and the lens that reads it.
  bruinplan: (c) => (
    <>
      <rect x="-8" y="-9" width="12" height="16" rx="1" {...solid(PAPER)} />
      {[-6, -2.5, 1, 4.5].map((y, i) => (
        <path key={y} d={`M-6 ${y}l1 1l1.6 -2M-2 ${y}h4`} {...line} strokeWidth="0.7" stroke={i < 3 ? c : INK} />
      ))}
      <circle cx="4" cy="2" r="4.2" {...solid("rgb(190 220 230 / 0.75)")} strokeWidth="1.4" />
      <path d="M7 5l3.5 3.5" {...line} strokeWidth="2" />
    </>
  ),
  // A sorting office: pigeonholes, and a brass clerk with a lamp for a face.
  "job-agent": (c) => (
    <>
      <rect x="-10" y="-8" width="12" height="14" {...solid("#8a6244")} />
      {[-6, -2.3, 1.4].map((y) =>
        [-8.6, -4.8, -1].map((x) => <rect key={`${x}${y}`} x={x} y={y} width="2.6" height="2.8" fill={y === -2.3 && x === -4.8 ? PAPER : "#4a3426"} />)
      )}
      <circle cx="6" cy="-1" r="3.4" {...solid(BRASS)} />
      <circle cx="6" cy="-1" r="1.3" fill="#fff6c8" />
      <path d="M3.5 3h5l1 4h-7z" {...solid(c)} />
    </>
  ),
  // A small machine asking a big one, and the table that says when.
  aria: (c) => (
    <>
      <rect x="0" y="-8" width="10" height="11" rx="1.5" {...solid(c)} />
      <circle cx="5" cy="-3" r="2" fill="#ffd98a" stroke={INK} strokeWidth="0.8" />
      <rect x="-10" y="-1" width="6" height="6" rx="1" {...solid("#b8a37f")} />
      <circle cx="-7" cy="2" r="1" fill={INK} />
      <path d="M-3 -1.5q1.5 -2 3 -1.5" {...line} strokeDasharray="0.1 1.6" strokeWidth="1.3" />
      <path d="M-9 8h18" {...line} />
    </>
  ),
  // Seven columns for seven committees; the Technology one is lit.
  "undergraduate-business-society": (c) => (
    <>
      <path d="M-10 -6h20l-10 -4z" {...solid(c)} />
      {[-9, -6, -3, 0, 3, 6, 9].map((x, i) => (
        <rect key={x} x={x - 1} y="-5" width="2" height="11" {...solid(i === 4 ? BRASS : PAPER)} strokeWidth="0.7" />
      ))}
      <path d="M-11 7h22" {...line} strokeWidth="1.5" />
    </>
  ),
  // A small temple front with party lights strung across it.
  "delta-sigma-pi": (c) => (
    <>
      <path d="M-9 -3l9 -6l9 6z" {...solid(c)} />
      <rect x="-8" y="-3" width="16" height="10" {...solid(PAPER)} />
      <rect x="-2.2" y="1" width="4.4" height="6" fill={c} stroke={INK} strokeWidth="0.8" />
      <path d="M-11 -5q5.5 5 11 0q5.5 5 11 0" {...line} strokeWidth="0.6" />
      {[-8, -4, 0, 4, 8].map((x, i) => (
        <circle key={x} cx={x} cy={x === 0 ? -5 : -3.2 + Math.abs(x % 8) * -0.1} r="1.1" fill={["#ffd98a", "#f28a6b", "#9fd7c8", "#ffd98a", "#f28a6b"][i]} stroke={INK} strokeWidth="0.5" />
      ))}
    </>
  ),
  // A globe with pins in it, and revenue growing beside it.
  "global-research-and-consulting": (c) => (
    <>
      <circle cx="-3" cy="-1" r="6.5" {...solid("#a9cfcf")} />
      <path d="M-9.5 -1h13M-3 -7.5c-3 4 -3 9 0 13M-3 -7.5c3 4 3 9 0 13" {...line} strokeWidth="0.6" />
      {[[-5, -4], [-1, 1], [-6, 2]].map(([x, y]) => <circle key={x + y} cx={x} cy={y} r="1" fill="#e2553f" stroke={INK} strokeWidth="0.5" />)}
      {[0, 1, 2].map((k) => (
        <rect key={k} x={5 + k * 2} y={6 - (k + 1) * 3} width="1.8" height={(k + 1) * 3} {...solid(k === 2 ? BRASS : c)} strokeWidth="0.6" />
      ))}
      <path d="M-11 6.5h22" {...line} />
    </>
  ),
  // A workshop: a commit graph wrought in iron, and a bench.
  "ucla-devx": (c) => (
    <>
      <path d="M-9 4h18M-9 4L-3 -3H4l5 -5M-3 -3L3 4" {...line} strokeWidth="1.3" stroke="#4a4a4a" />
      {[[-9, 4], [-3, -3], [4, -3], [9, -8], [3, 4], [9, 4]].map(([x, y]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r="1.7" {...solid(x === 9 && y === -8 ? BRASS : c)} strokeWidth="0.7" />
      ))}
      <rect x="-8" y="6.5" width="16" height="2.5" {...solid("#8a6244")} strokeWidth="0.7" />
    </>
  ),
};

// An entry with no emblem yet still gets a mark.
const fallback = (c) => <circle r="6" {...solid(c)} />;

/**
 * A landmark on the map: a round paved terrace ringed in its colour, its
 * emblem on top, and a pennant. The one in view lifts, bobs and glows.
 */
export function Landmark({ slug, x, z, active }) {
  const color = THEMES[slug]?.color ?? "#6e5540";
  const icon = ICONS[slug] ?? fallback;
  return (
    <g data-pin={slug} data-active={active || undefined} transform={`translate(${x} ${z})`}>
      <circle className="pin-glow" r="20" fill="#fff3c4" opacity="0" />
      <g className="pin-lift">
        <ellipse cx="3" cy="5" rx="16" ry="14" fill="rgb(30 25 18 / 0.3)" />
        <circle r="15" fill={PAPER} stroke={INK} strokeWidth="1.6" />
        <circle r="13" fill="none" stroke={color} strokeWidth="3" />
        <path d="M-12 -4a13 13 0 0 1 20 -8" fill="none" stroke="#fff" strokeOpacity="0.7" strokeWidth="1.4" strokeLinecap="round" />
        {icon(color)}
        <path d="M11 -11v-14" {...line} strokeWidth="1.2" />
        <path className="pennant" d="M11 -25l10 2.5l-10 3z" fill={color} stroke={INK} strokeWidth="0.9" strokeLinejoin="round" />
      </g>
    </g>
  );
}
