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
  slate: "#667a86",
  towerRoof: "#9a4a32",
  plaster: "#efe0bd",
  plasterShade: "#cdb68c",
  timber: "#7a5a3e",
  window: "#3b2f26",
  face: "#b8a07a",
  faceBase: "#8f7a58",
  water: "#78a1a8",
  waterLight: "#b9d3cf",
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

// The map is drawn in a slight bird's-eye tilt: what stands up (houses,
// towers, the walls) has its top lifted up the page by its height, and the
// face toward the viewer shows below it. Light comes from the upper left.
const WALL_H = 13;
const f = (n) => n.toFixed(1);
const pt = ([x, y]) => `${f(x)} ${f(y)}`;
const poly = (ps) => `M${ps.map(pt).join("L")}Z`;
const up = ([x, y], h) => [x, y - h];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/**
 * A block from above: footprint w by d at (x, z), turned by yaw, h tall, with a
 * gable, hip or pyramid roof. Its pieces go into `acc` as path data, so a
 * whole group of blocks is drawn as a handful of paths.
 */
function block(acc, { x, z, w, d, yaw, h, roof, color, chimney }) {
  const c = Math.cos(-yaw);
  const s = Math.sin(-yaw);
  const at = (u, v) => [x + u * c - v * s, z + u * s + v * c];
  const foot = [at(-w / 2, -d / 2), at(w / 2, -d / 2), at(w / 2, d / 2), at(-w / 2, d / 2)];
  const sh = 1.2 + h * 0.35;
  acc.shadow.push(poly(foot.map(([px, py]) => [px + sh, py + sh * 0.8])));

  // The walls that face the viewer, lit or in shade by which way they face.
  foot.forEach((a, i) => {
    const b = foot[(i + 1) % 4];
    const m = mix(a, b, 0.5);
    let nx = b[1] - a[1];
    let ny = a[0] - b[0];
    if (nx * (m[0] - x) + ny * (m[1] - z) < 0) [nx, ny] = [-nx, -ny];
    const len = Math.hypot(nx, ny);
    if (ny / len < 0.08) return;
    (nx / len > 0.35 ? acc.faceShade : acc.faceLit).push(poly([a, b, up(b, h), up(a, h)]));
    if (!acc.windows) return;
    acc.beams.push(`M${pt(up(a, h * 0.55))}L${pt(up(b, h * 0.55))}`);
    const n = len > 7 ? 2 : len > 3.5 ? 1 : 0;
    for (let k = 0; k < n; k++) {
      const t = n === 1 ? 0.5 : 0.28 + k * 0.44;
      const half = 0.75 / len;
      const p0 = mix(a, b, t - half);
      const p1 = mix(a, b, t + half);
      acc.windows.push(poly([up(p0, h * 0.18), up(p1, h * 0.18), up(p1, h * 0.45), up(p0, h * 0.45)]));
    }
  });

  // The roof: the footprint lifted, eaves a little wider for a house.
  const eave = roof === "pyramid" ? 1 : 1.12;
  const top = foot.map(([px, py]) => up([x + (px - x) * eave, z + (py - z) * eave], h));
  (acc.roofs[color] ??= []).push(poly(top));
  const centre = up([x, z], h);
  const lit = (ps) => {
    const m = ps.reduce((p, q) => [p[0] + q[0] / ps.length, p[1] + q[1] / ps.length], [0, 0]);
    return m[0] - centre[0] + (m[1] - centre[1]) < 0;
  };
  if (roof === "pyramid") {
    const apex = up(centre, Math.min(w, d) * 0.45);
    top.forEach((a, i) => {
      const tri = [a, top[(i + 1) % 4], apex];
      if (!lit(tri)) acc.roofShade.push(poly(tri));
      acc.lines.push(`M${pt(a)}L${pt(apex)}`);
    });
  } else {
    // The ridge runs the long way; a hip roof pulls its ends in.
    const [p, q, r2, s2] = w >= d ? [top[0], top[1], top[2], top[3]] : [top[1], top[2], top[3], top[0]];
    const e0 = mix(p, s2, 0.5);
    const e1 = mix(q, r2, 0.5);
    const inset = roof === "hip" ? 0.22 : 0;
    const r0 = mix(e0, e1, inset);
    const r1 = mix(e0, e1, 1 - inset);
    for (const slope of [[p, q, r1, r0], [r0, r1, r2, s2]]) if (!lit(slope)) acc.roofShade.push(poly(slope));
    if (inset) for (const e of [[p, r0], [s2, r0], [q, r1], [r2, r1]]) acc.lines.push(`M${pt(e[0])}L${pt(e[1])}`);
    if (!inset) for (const e of [[p, e0, s2], [q, e1, r2]]) acc.roofShade.push(poly(e)); // gable ends
    acc.lines.push(`M${pt(r0)}L${pt(r1)}`);
    if (chimney) {
      const cp = up(mix(r0, r1, 0.3), 1.6);
      acc.chimneys.push(poly([[cp[0] - 0.9, cp[1] - 0.9], [cp[0] + 0.9, cp[1] - 0.9], [cp[0] + 0.9, cp[1] + 1.8], [cp[0] - 0.9, cp[1] + 1.8]]));
    }
  }
}

function blocks(list, { windows = true } = {}) {
  const acc = { shadow: [], faceLit: [], faceShade: [], beams: [], windows: windows ? [] : null, roofs: {}, roofShade: [], lines: [], chimneys: [] };
  list.forEach((b) => block(acc, b));
  return acc;
}

/** One group of blocks: plaster houses, or stone towers. */
function Blocks({ acc, stone = false }) {
  const j = (a) => a.join("");
  return (
    <g strokeLinejoin="round">
      <path d={j(acc.shadow)} fill={C.shadow} />
      <path d={j(acc.faceLit)} fill={stone ? C.face : C.plaster} stroke={INK} strokeWidth="0.7" />
      <path d={j(acc.faceShade)} fill={stone ? C.faceBase : C.plasterShade} stroke={INK} strokeWidth="0.7" />
      {acc.windows && <path d={j(acc.beams)} stroke={C.timber} strokeWidth="0.6" fill="none" />}
      {acc.windows && <path d={j(acc.windows)} fill={C.window} />}
      {Object.entries(acc.roofs).map(([color, ds]) => (
        <path key={color} d={j(ds)} fill={color} stroke={INK} strokeWidth="0.8" />
      ))}
      <path d={j(acc.roofShade)} fill="#000" fillOpacity="0.22" />
      <path d={j(acc.lines)} stroke={INK} strokeWidth="0.6" strokeLinecap="round" fill="none" />
      <path d={j(acc.chimneys)} fill={C.stoneDark} stroke={INK} strokeWidth="0.5" />
    </g>
  );
}

// Half a ring, north (y < 0) or south: the walls are drawn in halves so what
// stands in front of a wall paints over it and what stands behind doesn't.
const half = (r, north) => (north ? `M${r} 0A${r} ${r} 0 0 0 ${-r} 0` : `M${-r} 0A${r} ${r} 0 0 0 ${r} 0`);
const FACE_STEPS = [0, WALL_H / 3, (2 * WALL_H) / 3];

/** Half a wall: its face (buttresses, courses of stone, a darker footing) under the walk along its top. */
function WallHalf({ r, north }) {
  const d = half(r, north);
  const lift = (k) => `translate(0 ${-k})`;
  return (
    <g fill="none">
      <path d={d} transform="translate(6 7)" stroke={C.shadow} strokeWidth="18" />
      {FACE_STEPS.map((k) => (
        <path key={k} d={d} transform={lift(k)} stroke={INK} strokeWidth="16" />
      ))}
      {FACE_STEPS.map((k, i) => (
        <path key={k} d={d} transform={lift(k)} stroke={i ? C.face : C.faceBase} strokeWidth="13.4" />
      ))}
      <path d={d} transform={lift(WALL_H / 2)} stroke={C.faceBase} strokeOpacity="0.8" strokeWidth="13" strokeDasharray="1.8 14" />
      {[WALL_H / 3, (2 * WALL_H) / 3].flatMap((k) =>
        [r + 6.7, r - 6.7].map((rr) => <path key={`${k}${rr}`} d={half(rr, north)} transform={lift(k)} stroke={INK} strokeOpacity="0.3" strokeWidth="0.6" />)
      )}
      <g transform={lift(WALL_H)}>
        <path d={d} stroke={INK} strokeWidth="16" />
        <path d={d} stroke={C.stone} strokeWidth="13.4" />
        <path d={half(r - 4.2, north)} stroke={C.stoneShade} strokeWidth="5" />
        <path d={half(r - 6.2, north)} stroke={C.stoneDark} strokeWidth="1" />
        <path d={half(r + 2.6, north)} stroke={C.stoneLight} strokeWidth="3.2" />
        <path d={d} stroke={INK} strokeOpacity="0.35" strokeWidth="13" strokeDasharray="0.5 11" />
        <path d={half(r + 7.4, north)} stroke={INK} strokeWidth="2.2" strokeDasharray="3 2.4" />
      </g>
    </g>
  );
}

const HOUSE_ROOFS = ["gable", "hip", "gable"];
const houseOf = ({ position: [x, , z], size: [w, , d], yaw, kind }, i) =>
  kind === "tower"
    ? { x, z, w: w * 1.2, d: d * 1.2, yaw, h: 11, roof: "pyramid", color: C.slate }
    : { x, z, w, d, yaw, h: 3.4 + (i % 3) * 0.9, roof: HOUSE_ROOFS[i % 3], color: C.roofs[i % C.roofs.length], chimney: i % 4 === 1 };

// The town in drawing order, back to front: each wall's north half, the
// houses between it and the next, down to the centre, then out again through
// the south halves.
const SCENE = (() => {
  const towers = world.anchors.filter((a) => a.kind === "wall");
  const houses = world.houses.map((h, i) => ({ ...houseOf(h, i), ring: h.ring }));
  const band = (ring, north) => blocks(houses.filter((h) => h.ring === ring && h.z < 0 === north));
  const wallTowers = (ring, north) =>
    blocks(
      towers
        .filter((t) => t.ring === ring && t.position[2] < 0 === north)
        .map(({ position: [x, , z], angle }) => ({ x, z, w: 12, d: 12, yaw: angle, h: WALL_H + 4, roof: "pyramid", color: C.towerRoof })),
      { windows: false }
    );
  const gate = (r) => blocks([{ x: r, z: 0, w: 22, d: 34, yaw: 0, h: WALL_H + 7, roof: "hip", color: C.slate }], { windows: false });
  const keep = blocks([{ x: 0, z: 0, w: 28, d: 28, yaw: 0, h: 18, roof: "pyramid", color: C.towerRoof }], { windows: false });
  const out = [];
  WALL.radii.forEach((r, ring) => {
    out.push({ wall: r, north: true, towers: wallTowers(ring, true) });
    if (ring < 2) out.push({ houses: band(ring, true) });
  });
  out.push({ houses: band(2, true) }, { keep }, { houses: band(2, false) });
  [...WALL.radii].reverse().forEach((r, k) => {
    const ring = 2 - k;
    out.push({ wall: r, north: false, towers: wallTowers(ring, false) }, { gate: gate(r) });
    if (ring > 0) out.push({ houses: band(ring - 1, false) });
  });
  return out;
})();

// Furrows over the fields, three ways, so the patchwork reads as ploughed.
const FURROWS = [0, 60, 120];

/** The town from above, drawn once. Our own drawing of the world's layout. */
const Painting = memo(function Painting() {
  const moat = WALL.radii[0] + 13;
  return (
    <>
      <defs>
        {FURROWS.map((angle) => (
          <pattern key={angle} id={`furrow-${angle}`} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform={`rotate(${angle})`}>
            <path d="M0 2.5h5" stroke={INK} strokeOpacity="0.13" strokeWidth="0.8" />
          </pattern>
        ))}
      </defs>
      <rect x="-3000" y="-3000" width="6000" height="6000" fill={C.forest} />
      {FIELDS.map((field, i) => (
        <g key={i}>
          <path d={field.d} fill={field.fill} stroke={INK} strokeOpacity="0.45" strokeWidth="0.9" />
          {i % 4 !== 3 && <path d={field.d} fill={`url(#furrow-${FURROWS[i % 3]})`} />}
        </g>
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

      {/* The moat round the outer wall, with a ripple on it, and the bridge the road takes over it. */}
      <circle r={moat} fill="none" stroke={INK} strokeWidth="12" />
      <circle r={moat} fill="none" stroke={C.water} strokeWidth="9.6" />
      <circle r={moat - 1.5} fill="none" stroke={C.waterLight} strokeWidth="1" strokeDasharray="6 9" />

      <circle r={WALL.radii[0]} fill={C.town} />
      {/* Lanes: a ring road inside each wall, and the road in through the gates. */}
      {WALL.radii.map((r, i) => (
        <circle key={r} r={r - (i === 2 ? 20 : 26)} fill="none" stroke={C.lane} strokeWidth="4" />
      ))}
      <rect x="0" y="-5" width="560" height="10" fill={C.lane} stroke={INK} strokeOpacity="0.4" strokeWidth="0.8" />
      <g transform={`translate(${moat} 0)`}>
        <rect x="-9" y="-1" width="18" height="13" fill={C.shadow} />
        <rect x="-8" y="-7" width="16" height="14" fill={C.timber} stroke={INK} strokeWidth="1" />
        <path d="M-8 -3.5h16M-8 0h16M-8 3.5h16" stroke={INK} strokeOpacity="0.35" strokeWidth="0.6" />
        <path d="M-8 -7h16M-8 7h16" stroke={INK} strokeWidth="1.6" />
      </g>

      {world.filler.map(({ position: [x, , z], scale }, i) => (
        <g key={i}>
          <circle cx={x + 2} cy={z + 3} r={5 * scale} fill={C.shadow} />
          <circle cx={x} cy={z} r={5 * scale} fill={C.woodLight} stroke={INK} strokeWidth="0.8" />
          <circle cx={x - 1.5 * scale} cy={z - 1.5 * scale} r={1.8 * scale} fill={C.woodShine} />
        </g>
      ))}

      {SCENE.map((part, i) =>
        part.wall ? (
          <g key={i}>
            <WallHalf r={part.wall} north={part.north} />
            <Blocks acc={part.towers} stone />
          </g>
        ) : (
          <Blocks key={i} acc={part.houses ?? part.gate ?? part.keep} stone={!part.houses} />
        )
      )}

      {/* Each wall carries the name of the section it opens onto, on banners hung along its top. */}
      <g transform={`translate(0 ${-WALL_H})`}>
        {WALL.radii.map((r, i) => bands[i] && <Banners key={r} r={r} name={bands[i].name} id={`wall-name-${i}`} />)}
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
