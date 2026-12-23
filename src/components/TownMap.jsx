import { memo, useCallback, useRef } from "react";
import { WALL } from "../world/layout.js";
import { STOPS, world } from "../lib/route";
import { bands } from "../data/site";
import { useCamera } from "../lib/useCamera";
import { INK, Landmark } from "./Landmarks";

// Scene-only colours (PRD §6): the map never carries text. Painted like a
// cartoon background: flat colour, one shade per surface, ink outlines, and
// hard shadows cast down and to the right.
const C = {
  forest: "#4f6b3a",
  wood: "#3f5c30",
  woodLight: "#6c8f4a",
  woodShine: "#8fb062",
  town: "#a9c27e",
  lane: "#e2d2a6",
  stone: "#d9c9a8",
  stoneShade: "#a8916f",
  stoneDark: "#7d6a52",
  stoneLight: "#f2e8d2",
  shadow: "rgb(28 24 16 / 0.32)",
  fields: ["#c2b56f", "#94b263", "#adc171", "#d0bd7f", "#83a35a"],
  roofs: ["#b4553c", "#8d6449", "#a7724f", "#667a86", "#c06a48"],
};

// A small seeded random, so the fields are the same on every visit.
function seeded(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// An annular sector: the patchwork of fields outside the outer wall.
function sector(r0, r1, a0, a1) {
  const p = (r, a) => `${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}`;
  return `M${p(r0, a0)} L${p(r1, a0)} A${r1} ${r1} 0 0 1 ${p(r1, a1)} L${p(r0, a1)} A${r0} ${r0} 0 0 0 ${p(r0, a0)}Z`;
}

const FIELDS = (() => {
  const rand = seeded(2714);
  const out = [];
  for (const [r0, r1, n] of [
    [276, 334, 26],
    [334, 404, 30],
    [404, 484, 34],
  ]) {
    for (let k = 0; k < n; k++) {
      const a0 = (k / n) * Math.PI * 2 + rand() * 0.02;
      const a1 = ((k + 1) / n) * Math.PI * 2 - 0.012;
      out.push({ d: sector(r0 + 3, r1 - 3, a0, a1), fill: C.fields[Math.floor(rand() * C.fields.length)] });
    }
  }
  return out;
})();

// The gate of every ring faces the start, along +x, where the road comes in.
const SUN = "translate(4 6)";

// An arc of radius r centred on angle t (radians, clockwise from east), `half`
// radians each side. Below the middle it runs the other way, so text along it
// stays upright.
function arc(r, t, half) {
  const p = (a) => `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
  return Math.sin(t) > 0.05
    ? `M${p(t + half)}A${r} ${r} 0 0 0 ${p(t - half)}`
    : `M${p(t - half)}A${r} ${r} 0 0 1 ${p(t + half)}`;
}

/**
 * A wall's name on parchment banners hung along it, a few to a ring, so it
 * reads wherever the camera crosses that wall. None on the gate (east).
 */
function Banners({ r, name, id }) {
  const size = 11;
  const n = r > 200 ? 6 : r > 100 ? 4 : 3;
  // Half the banner's length, in radians: the name's width plus a margin.
  const half = (name.length * size * 0.24 + 10) / r;
  return (
    <g data-inscription={name}>
      {Array.from({ length: n }, (_, k) => {
        const t = ((k + 0.5) / n) * Math.PI * 2;
        const d = arc(r, t, half);
        return (
          <g key={k}>
            <path d={d} transform="translate(2.5 3.5)" fill="none" stroke={C.shadow} strokeWidth="19" />
            <path d={d} fill="none" stroke={INK} strokeWidth="19.5" />
            <path d={d} fill="none" stroke="#f3e6c8" strokeWidth="16.5" />
            <path id={`${id}-${k}`} d={d} fill="none" />
            <text
              fontFamily='"Instrument Serif", Georgia, serif'
              fontSize={size}
              letterSpacing="0.4"
              dominantBaseline="central"
              textAnchor="middle"
              fill={INK}
            >
              <textPath href={`#${id}-${k}`} startOffset="50%">
                {name}
              </textPath>
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** A wall seen from above: a massive band of dressed stone, its parapet teeth on the outside, its inner face in shadow. */
function Wall({ r }) {
  return (
    <g>
      <circle r={r} fill="none" stroke={C.shadow} strokeWidth="18" transform={SUN} />
      <circle r={r} fill="none" stroke={INK} strokeWidth="16" />
      <circle r={r} fill="none" stroke={C.stone} strokeWidth="13.4" />
      <circle r={r - 4.2} fill="none" stroke={C.stoneShade} strokeWidth="5" />
      <circle r={r - 6.2} fill="none" stroke={C.stoneDark} strokeWidth="1" />
      <circle r={r + 2.6} fill="none" stroke={C.stoneLight} strokeWidth="3.2" />
      {/* Joints between the great blocks, and the parapet's teeth. */}
      <circle r={r} fill="none" stroke={INK} strokeOpacity="0.35" strokeWidth="13" strokeDasharray="0.5 11" />
      <circle r={r + 7.4} fill="none" stroke={INK} strokeWidth="2.2" strokeDasharray="3 2.4" />
    </g>
  );
}

/** The town from above, drawn once. Our own drawing of the world's layout. */
const Painting = memo(function Painting() {
  const towers = world.anchors.filter((anchor) => anchor.kind === "wall");
  return (
    <>
      <rect x="-3000" y="-3000" width="6000" height="6000" fill={C.forest} />
      {FIELDS.map((field, i) => (
        <path key={i} d={field.d} fill={field.fill} stroke={INK} strokeOpacity="0.45" strokeWidth="0.9" />
      ))}
      {world.woods.map(({ position: [x, , z], scale }, i) => (
        <circle key={`s${i}`} cx={x + 3 * scale} cy={z + 4 * scale} r={7 * scale} fill={C.shadow} />
      ))}
      {world.woods.map(({ position: [x, , z], scale }, i) => (
        <g key={i}>
          <circle cx={x} cy={z} r={7 * scale} fill={C.woodLight} stroke={INK} strokeWidth="0.9" />
          <circle cx={x + 1.6 * scale} cy={z + 1.6 * scale} r={4.6 * scale} fill={C.wood} />
          <circle cx={x - 2.4 * scale} cy={z - 2.4 * scale} r={2.2 * scale} fill={C.woodShine} />
        </g>
      ))}

      <circle r={WALL.radii[0]} fill={C.town} />
      {/* Lanes: a ring road inside each wall, and the road in through the gates. */}
      {WALL.radii.map((r, i) => (
        <circle key={r} r={r - (i === 2 ? 20 : 26)} fill="none" stroke={C.lane} strokeWidth="4" />
      ))}
      <rect x="0" y="-5" width="560" height="10" fill={C.lane} stroke={INK} strokeOpacity="0.4" strokeWidth="0.8" />

      {world.filler.map(({ position: [x, , z], scale }, i) => (
        <g key={i}>
          <circle cx={x + 2} cy={z + 3} r={5 * scale} fill={C.shadow} />
          <circle cx={x} cy={z} r={5 * scale} fill={C.woodLight} stroke={INK} strokeWidth="0.8" />
          <circle cx={x - 1.5 * scale} cy={z - 1.5 * scale} r={1.8 * scale} fill={C.woodShine} />
        </g>
      ))}
      {world.houses.map(({ position: [x, , z], size: [w, , d], yaw, kind }, i) => {
        const tower = kind === "tower";
        return (
          <g key={i} transform={`translate(${x.toFixed(1)} ${z.toFixed(1)}) rotate(${((-yaw * 180) / Math.PI).toFixed(1)})`}>
            <rect x={-w / 2 + 1.6} y={-d / 2 + 2.4} width={w} height={d} fill={C.shadow} />
            <rect
              x={-w / 2}
              y={-d / 2}
              width={w}
              height={d}
              fill={tower ? C.stone : C.roofs[i % C.roofs.length]}
              stroke={INK}
              strokeWidth="0.8"
            />
            {tower ? (
              <circle r={Math.min(w, d) * 0.28} fill={C.stoneShade} stroke={INK} strokeWidth="0.6" />
            ) : (
              <>
                {/* One slope in light, one in shade, and the ridge between. */}
                <rect x={-w / 2} y="0" width={w} height={d / 2} fill="#000" fillOpacity="0.2" />
                <line x1={-w / 2} x2={w / 2} y1="0" y2="0" stroke={INK} strokeWidth="0.7" />
                <line x1={-w / 2 + 0.8} x2={w / 2 - 0.8} y1={-d / 2 + 0.9} y2={-d / 2 + 0.9} stroke="#fff" strokeOpacity="0.35" strokeWidth="0.6" />
              </>
            )}
          </g>
        );
      })}

      {WALL.radii.map((r) => (
        <Wall key={r} r={r} />
      ))}
      {towers.map(({ position: [x, , z], id }) => (
        <g key={id} transform={`translate(${x} ${z})`}>
          <rect x="-4.5" y="-3.5" width="13" height="13" fill={C.shadow} />
          <rect x="-6.5" y="-6.5" width="13" height="13" fill={C.stone} stroke={INK} strokeWidth="1.4" />
          <path d="M-6.5 6.5h13v-13z" fill={C.stoneShade} />
          <rect x="-6.5" y="-6.5" width="13" height="13" fill="none" stroke={INK} strokeWidth="1.4" />
          <rect x="-3" y="-3" width="6" height="6" fill={C.stoneLight} stroke={INK} strokeWidth="0.7" />
        </g>
      ))}
      {/* A gatehouse on every wall where the road passes through. */}
      {WALL.radii.map((r) => (
        <g key={r} transform={`translate(${r} 0)`}>
          <rect x="-8" y="-14" width="20" height="32" fill={C.shadow} />
          <rect x="-11" y="-17" width="22" height="34" fill={C.stone} stroke={INK} strokeWidth="1.6" />
          <path d="M-11 17h22v-34z" fill={C.stoneShade} />
          <rect x="-11" y="-17" width="22" height="34" fill="none" stroke={INK} strokeWidth="1.6" />
          <rect x="-11" y="-5" width="22" height="10" fill="#3b2f26" stroke={INK} strokeWidth="1" />
          <path d="M-11 -11h22M-11 11h22" stroke={INK} strokeOpacity="0.5" strokeWidth="0.7" />
        </g>
      ))}
      {/* Each wall carries the name of the section it opens onto, on banners hung over its towers. */}
      {WALL.radii.map((r, i) => bands[i] && <Banners key={r} r={r} name={bands[i].name} id={`wall-name-${i}`} />)}
      {/* The keep at the centre. */}
      <g>
        <rect x="-11" y="-9" width="24" height="24" fill={C.shadow} />
        <rect x="-14" y="-14" width="28" height="28" fill={C.stone} stroke={INK} strokeWidth="1.8" />
        <path d="M-14 14h28v-28z" fill={C.stoneShade} />
        <rect x="-14" y="-14" width="28" height="28" fill="none" stroke={INK} strokeWidth="1.8" />
        <rect x="-7" y="-7" width="14" height="14" fill={C.stoneLight} stroke={INK} strokeWidth="1" />
      </g>
    </>
  );
});

/**
 * The expedition's map: the walled town from above, filling the screen behind
 * the page. The camera (useCamera) flies over it as you scroll, from the
 * overview to each wall and each landmark in turn. Each landmark is an
 * emblem of its set piece; the one in view lifts and glows. Decorative: every fact is in the cards.
 */
export default function TownMap({ active }) {
  const view = useRef(null);
  const apply = useCallback(({ x, z, s, fx, fy }) => {
    const el = view.current;
    if (!el) return;
    // The SVG is drawn with "slice": this many px per map unit.
    const unit = Math.max(window.innerWidth, window.innerHeight) / 1000;
    const wide = window.innerWidth >= 1024;
    const ox = wide ? (fx * window.innerWidth) / unit : 0;
    const oy = wide ? 0 : (fy * window.innerHeight) / unit;
    el.style.transform = `translate(${ox}px, ${oy}px) scale(${s}) translate(${-x}px, ${-z}px)`;
  }, []);
  useCamera(STOPS, apply);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#4f6b3a]">
      <svg viewBox="-500 -500 1000 1000" preserveAspectRatio="xMidYMid slice" className="block h-full w-full">
        <g ref={view} style={{ transformOrigin: "0 0" }}>
          <Painting />
          {world.landmarks.map(({ slug, position: [x, , z] }) => (
            <Landmark key={slug} slug={slug} x={x} z={z} active={slug === active} />
          ))}
        </g>
      </svg>
      {/* Edges in shadow, so the eye goes to the middle, and the grain over it all. */}
      <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse at center, transparent 55%, rgb(30 26 18 / 0.45))" }} />
      <div className="ground-grain absolute inset-0" />
    </div>
  );
}
