// Guided travel (PRD §5.4): a fixed route over the concentric walls, played
// as scripted hops. Pure, like layout.js. Every target can be reached.
import { WAYPOINTS_PER_WALL, angleOf, lineOfSight, polar, radiusOf, ringOf } from "./layout.js";

const ABOVE_PAD = 4;
const LIFT_CLEAR = 2;
const LIFT_RADIUS = 15;

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const hop = (from, to, drop = false) => ({
  from,
  to,
  drop,
  duration: drop ? 0.3 : 0.4 + 0.006 * dist(from, to),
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
  const wallTop = world.rings[0].wallHeight + 1.5;
  const hops = [];
  let at = [...fromPosition];
  const go = (to, drop) => {
    hops.push(shape(world, hop(at, to, drop)));
    at = to;
  };

  const from = rank(ringOf(at, radii));
  const to = rank(target.ring);
  const end = stand(target.pad);
  const above = [end[0], target.pad.top + ABOVE_PAD, end[2]];

  // Start field to start field (start ↔ board): one direct hop.
  if (from === -1 && to === -1) {
    go(end);
    return { hops };
  }

  // Lift clear of anything nearby before the first arc, unless already high.
  const onWall = radii.some((R) => Math.abs(radiusOf(at) - R) < 4) && at[1] > wallTop - 3;
  if (!onWall) {
    const ceiling = tallestNear(world, at) + LIFT_CLEAR;
    if (ceiling > at[1] + 0.5) go([at[0], ceiling, at[2]]);
  }

  // Which walls the route stands on, in order.
  let walls;
  if (to > from) walls = range(from + 1, to);
  else if (to < from) walls = range(from, to + 1);
  else walls = [from + 1 < radii.length ? from + 1 : from];

  const step = (Math.PI * 2) / WAYPOINTS_PER_WALL;
  const snap = (a) => Math.round(a / step) * step;
  let angle = snap(angleOf(at));
  for (const w of walls) go(polar(radii[w], angle, wallTop));

  // Go around the last wall to the target's angle, up to three waypoints
  // (45°) per hop: the chord stays above every house and landmark.
  const goal = snap(angleOf(end));
  let delta = (((goal - angle) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
  const R = radii[walls[walls.length - 1]];
  while (Math.abs(delta) > step / 2) {
    const n = Math.min(3, Math.round(Math.abs(delta) / step));
    angle += Math.sign(delta) * step * n;
    delta -= Math.sign(delta) * step * n;
    go(polar(R, angle, wallTop));
  }

  go(above);
  go(end, true);
  return { hops };
}

function range(a, b) {
  const out = [];
  if (a <= b) for (let i = a; i <= b; i++) out.push(i);
  else for (let i = a; i >= b; i--) out.push(i);
  return out;
}

function tallestNear(world, at) {
  let top = 0;
  for (const c of world.colliders) {
    if (c.kind !== "box") continue;
    const cx = Math.max(c.min[0], Math.min(at[0], c.max[0]));
    const cz = Math.max(c.min[2], Math.min(at[2], c.max[2]));
    if (Math.hypot(at[0] - cx, at[2] - cz) < LIFT_RADIUS) top = Math.max(top, c.max[1]);
  }
  return top;
}

// The swing (PRD §5.5). Each hop is a cubic Bézier: the first control point
// sits low, so the body drops into a pendulum dip under its anchor, and the
// second sits high, so it's released on the upswing, flies over the top and
// comes down onto the next point. Time is eased so the body is slow as the
// cables catch, fastest at the bottom of the dip and slow again at the top.
// Drops (the last metre onto a pad) fall under gravity.
const SAG_MAX = 14;
const RISE_MAX = 7;
const GROUND_CLEAR = 2;
const ROOF_CLEAR = 6; // house colliders stop at the eaves; the roof sits above

const lerp = (a, b, t) => a + (b - a) * t;

export function hopPosition(h, t) {
  if (h.drop) {
    const u = t * t;
    return [0, 1, 2].map((i) => lerp(h.from[i], h.to[i], u));
  }
  const u = t - Math.sin(2 * Math.PI * t) / (4 * Math.PI);
  const lowY = h.from[1] - 2.2 * (h.sag ?? 0);
  const highY = Math.max(h.from[1], h.to[1]) + 2.5 * (h.rise ?? 0);
  const p1 = [lerp(h.from[0], h.to[0], 0.35), lowY, lerp(h.from[2], h.to[2], 0.35)];
  const p2 = [lerp(h.from[0], h.to[0], 0.8), highY, lerp(h.from[2], h.to[2], 0.8)];
  const a = (1 - u) ** 3;
  const b = 3 * (1 - u) ** 2 * u;
  const c = 3 * (1 - u) * u * u;
  const d = u ** 3;
  return [0, 1, 2].map((i) => a * h.from[i] + b * p1[i] + c * p2[i] + d * h.to[i]);
}

// The deepest dip (up to 14 m) whose path stays clear of the ground, walls,
// landmarks and house roofs; a flat arc if none is. Then the cables' anchor.
function shape(world, h) {
  if (h.drop) return h;
  const L = Math.hypot(h.to[0] - h.from[0], h.to[2] - h.from[2]);
  const room = Math.max(0, Math.min(h.from[1], h.to[1]) - GROUND_CLEAR) / 2.2;
  const want = Math.min(SAG_MAX, 0.2 * L, room);
  const rise = Math.min(RISE_MAX, 1.5 + 0.06 * L);
  let shaped = { ...h, sag: 0, rise };
  for (const sag of [want, want / 2]) {
    const candidate = { ...h, sag, rise };
    if (sag > 0 && clearPath(world, candidate)) {
      shaped = candidate;
      break;
    }
  }
  return { ...shaped, anchor: anchorFor(world, shaped) };
}

export function clearPath(world, h, samples = 24) {
  const houses = new Set(world.houses.map((house) => house.collider));
  let prev = hopPosition(h, 0);
  for (let s = 1; s <= samples; s++) {
    const p = hopPosition(h, s / samples);
    if (p[1] < 0.4) return false;
    if (!lineOfSight(world, prev, p)) return false;
    for (const i of houses) {
      const c = world.colliders[i];
      const inside = p[0] > c.min[0] && p[0] < c.max[0] && p[2] > c.min[2] && p[2] < c.max[2];
      if (inside && p[1] < c.max[1] + ROOF_CLEAR) return false;
    }
    prev = p;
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
