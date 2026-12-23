// Guided travel (PRD §5.4): a fixed route over the concentric walls, played
// as scripted hops. Pure, like layout.js. Every target can be reached.
import { WAYPOINTS_PER_WALL, angleOf, polar, radiusOf, ringOf, roofAt } from "./layout.js";

const ABOVE_PAD = 4;

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const hop = (from, to, drop = false) => ({
  from,
  to,
  drop,
  duration: drop ? 0.15 * Math.sqrt(dist(from, to)) : 0.4 + 0.006 * dist(from, to),
});

export const padOf = (world, id) =>
  id === "board" ? world.board.pad : world.landmarks.find((l) => l.slug === id)?.pad;

function targetPad(world, targetId) {
  if (targetId === "board") return { pad: world.board.pad, ring: "field" };
  const landmark = world.landmarks.find((l) => l.slug === targetId);
  return landmark ? { pad: landmark.pad, ring: landmark.ring } : null;
}

const rank = (ring) => (ring === "field" ? -1 : ring);
const stand = (pad) => [pad.center[0], pad.top + 0.5, pad.center[2]];

export function planTravel(world, fromPosition, targetId) {
  const target = targetPad(world, targetId);
  if (!target) return { hops: [] };
  const radii = world.rings.map((r) => r.wallRadius);
  const wallTop = world.rings[0].wallHeight + 2.5;
  const hops = [];
  let at = [...fromPosition];
  const go = (h) => {
    hops.push(h);
    at = h.to;
  };

  const from = rank(ringOf(at, radii));
  const to = rank(target.ring);
  const end = stand(target.pad);

  // Start field to start field (start ↔ board): one direct hop.
  if (from === -1 && to === -1) return { hops: [swing(world, at, end)] };

  // Which walls the route stands on, in order.
  let walls;
  if (to > from) walls = range(from + 1, to);
  else if (to < from) walls = range(from, to + 1);
  else walls = [from + 1 < radii.length ? from + 1 : from];

  const step = (Math.PI * 2) / WAYPOINTS_PER_WALL;
  const snap = (a) => Math.round(a / step) * step;
  let angle = snap(angleOf(at));

  // Off the ground or a pad: straight up on the cables, no higher than it
  // takes for the first swing to leave clean, to the nearest point it can.
  if (at[1] < wallTop - 1) {
    const first = best(
      [0, 5, 10, 16, 24, 34, 46].flatMap((lift) =>
        [0, 1, -1].map((k) => {
          const up = [at[0], at[1] + lift, at[2]];
          return { up: lift && up, k, swing: swing(world, up, polar(radii[walls[0]], angle + k * step, wallTop)) };
        })
      )
    );
    if (first.up) go(swing(world, at, first.up));
    go(first.swing);
    angle += first.k * step;
    walls.shift();
  }
  for (const w of walls) {
    const next = best([0, 1, -1].map((k) => ({ k, swing: swing(world, at, polar(radii[w], angle + k * step, wallTop)) })));
    go(next.swing);
    angle += next.k * step;
  }

  // Go around the last wall to the target's angle, up to three waypoints
  // (45°) per hop; fewer, keeping to the wall, where a long chord is blocked.
  const R = radiusOf(at);
  const goal = snap(angleOf(end));
  let left = Math.round((((goal - angle) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) / step) - WAYPOINTS_PER_WALL / 2;
  while (left) {
    const reach = [3, 2, 1].filter((n) => n <= Math.abs(left)).map((n) => n * Math.sign(left));
    const next = best(reach.map((k) => ({ k, swing: swing(world, at, polar(R, angle + k * step, wallTop)) })));
    go(next.swing);
    angle += next.k * step;
    left -= next.k;
  }

  const last = best([ABOVE_PAD, 6, 9, 12].map((up) => ({ swing: swing(world, at, [end[0], target.pad.top + up, end[2]]) })));
  go(last.swing);
  go(hop(at, end, true));
  return { hops };
}

// The first way through that touches nothing, or the least bad.
const best = (ways) => ways.find((w) => w.swing.clear) ?? ways[0];

function range(a, b) {
  const out = [];
  if (a <= b) for (let i = a; i <= b; i++) out.push(i);
  else for (let i = a; i >= b; i--) out.push(i);
  return out;
}

// The swing (PRD §5.3). Each hop is a quartic Bézier: a short leap clears the
// edge he's standing on, then the body drops into a pendulum dip under its
// anchor, is released on the upswing, flies over the top and comes down onto
// the next point. Time is eased so the body is slow as the cables catch,
// fastest at the bottom of the dip and slow again at the top. Drops (the last
// metres onto a pad) fall under gravity.
const SAG_MAX = 14;
const RISE_MAX = 7;

const lerp = (a, b, t) => a + (b - a) * t;
const ALONG = [0, 0.12, 0.42, 0.8, 1];

export function hopPosition(h, t) {
  if (h.drop) {
    const u = t * t;
    return [0, 1, 2].map((i) => lerp(h.from[i], h.to[i], u));
  }
  const u = t - Math.sin(2 * Math.PI * t) / (4 * Math.PI);
  const v = 1 - u;
  const weights = [v ** 4, 4 * v ** 3 * u, 6 * v * v * u * u, 4 * v * u ** 3, u ** 4];
  const top = Math.max(h.from[1], h.to[1]) + 2.5 * (h.rise ?? 0);
  const ys = [h.from[1], h.from[1] + (h.leap ?? 0), h.from[1] - 2.9 * (h.sag ?? 0), top, h.to[1]];
  const along = weights.reduce((sum, w, i) => sum + w * ALONG[i], 0);
  return [lerp(h.from[0], h.to[0], along), weights.reduce((sum, w, i) => sum + w * ys[i], 0), lerp(h.from[2], h.to[2], along)];
}

// The deepest dip whose path touches nothing. If even a flat arc is blocked,
// go up and over. `clear` says whether it worked.
function swing(world, from, to) {
  const h = hop(from, to);
  const L = Math.hypot(to[0] - from[0], to[2] - from[2]);
  if (L < 1) return { ...h, sag: 0, rise: 0, leap: 0, clear: clearPath(world, h), anchor: anchorFor(world, h) };
  const deepest = Math.min(SAG_MAX, 0.2 * L);
  const rise = Math.min(RISE_MAX, 1.5 + 0.06 * L);
  const shapes = [1, 0.75, 0.5, 0.3, 0.15, 0].flatMap((k) => [2, 6, 12].map((leap) => ({ sag: deepest * k, rise, leap })));
  shapes.push(...[2, 3, 4].map((k) => ({ sag: 0, rise: rise * k, leap: 6 * k })));
  const shape = shapes.find((s) => clearPath(world, { ...h, ...s }));
  const shaped = { ...h, ...(shape ?? { sag: 0, rise, leap: 2 }), clear: Boolean(shape) };
  return { ...shaped, anchor: anchorFor(world, shaped) };
}

// Whether the scout's whole body stays above everything on the way. y is
// half a metre over his soles.
export function clearPath(world, h) {
  const samples = Math.ceil(dist(h.from, h.to) / 1.5) + 8;
  for (let s = 0; s <= samples; s++) {
    const [x, y, z] = hopPosition(h, s / samples);
    if (y < roofAt(world, x, z) + 0.49) return false;
  }
  return true;
}

// Where the two cables hook: the real anchor (wall top, roof, flagpole,
// titan shoulder) nearest the pivot of the swing, ahead and above the dip.
// Open air above the pivot if nothing is near.
export function anchorFor(world, h) {
  const dx = h.to[0] - h.from[0];
  const dz = h.to[2] - h.from[2];
  const L2 = dx * dx + dz * dz;
  const top = Math.max(h.from[1], h.to[1]);
  const ideal = [h.from[0] + dx * 0.6, top + 8 + 0.1 * Math.sqrt(L2), h.from[2] + dz * 0.6];
  let best = null;
  let bestD = 25 + 0.6 * Math.sqrt(L2);
  for (const a of world.anchors) {
    const ahead = (a.position[0] - h.from[0]) * dx + (a.position[2] - h.from[2]) * dz;
    if (L2 > 1 && ahead < 0.2 * L2) continue;
    if (a.position[1] < Math.min(h.from[1], h.to[1]) - 2) continue;
    const d = Math.hypot(a.position[0] - ideal[0], a.position[1] - ideal[1], a.position[2] - ideal[2]);
    if (d < bestD) {
      best = a.position;
      bestD = d;
    }
  }
  return best ?? ideal;
}

// One stop forward or back from where you are, in sidebar order: the board,
// then the landmarks ring by ring, wrapping. From nowhere, Next is the first
// stop and Previous the last.
export function stepStop(hereId, world, dir) {
  const order = ["board", ...world.landmarks.map((l) => l.slug)];
  const i = order.indexOf(hereId);
  if (i === -1) return dir > 0 ? order[0] : order.at(-1);
  return order[(i + dir + order.length) % order.length];
}
