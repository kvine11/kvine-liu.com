// The world, generated from site.js (PRD §4.1). Pure: plain [x, y, z] arrays,
// no three.js, so it runs under node in tests. A point at radius r, angle θ,
// height y is [r cos θ, y, −r sin θ].
import { slugify } from "../lib/slug.js";

export const SEED = 2714;

export const WALL = { radii: [260, 160, 70], height: 40, thickness: 6 };
export const WAYPOINTS_PER_WALL = 24;
export const ANCHOR_LIFT = 1; // wall anchors sit this far above the parapet
const MODELS = [
  { model: "watchtower", height: 22 },
  { model: "library", height: 14 },
  { model: "guild-hall", height: 12 },
];
const LANDMARK_HALF = 7;
const FLAG_HEIGHT = 6;
export const FLAG_INSET = 1.5; // the flagpole stands in a pad corner, clear of where you land
// A dense town: houses packed up to 1.2 m apart, plus a few tall bell
// towers per ring (placed first, so they always fit).
const HOUSES = [320, 190, 45];
const TOWERS = [5, 3, 1];
// Far enough out to take in the wall, the gate and the sky above them.
const START_OUT = 118;
const GROUND_RADIUS = 440;
const FARMS = 16;
const WOODS = 640;
export const START_CLEAR = { at: [WALL.radii[0] + START_OUT, 0, 0] };
// The keep at the very centre: the skyline's one landmark with no card.
export const KEEP = { position: [0, 0, 0], half: 9.5, height: 68 };
const TITAN = { height: 25, half: 3 };

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const polar = (r, theta, y = 0) => [r * Math.cos(theta), y, -r * Math.sin(theta)];
export const radiusOf = ([x, , z]) => Math.hypot(x, z);
export const angleOf = ([x, , z]) => Math.atan2(-z, x);

// Which ring a point is in: 0 is the outer ring, rings.length − 1 the centre,
// "field" outside the outer wall. A wall top counts as the ring inside it.
export function ringOf(position, radii = WALL.radii, thickness = WALL.thickness) {
  const r = radiusOf(position);
  if (r > radii[0] + thickness / 2) return "field";
  let ring = 0;
  for (let i = 1; i < radii.length; i++) if (r <= radii[i] + thickness / 2) ring = i;
  return ring;
}

// Which way to look on landing: along the ring, over the roofs, never at the
// wall across the street. Of the two ways, the one with the sun behind you,
// so the town is lit. In the centre, turn in toward the keep. Yaw 0 faces −z.
const SUN_BEARING = Math.atan2(0.93, 0.36); // matches Sky.jsx
export function viewAlong(angle, centre = false) {
  const lit = Math.cos(angle + Math.PI / 2 - SUN_BEARING) < 0;
  const turn = centre ? 0.9 : 0;
  return lit ? angle + turn : angle + Math.PI - turn;
}

// Watch towers stand on the outer face, midway between two waypoints, where
// no swing passes. Decoration: no colliders.
const TOWERS_ON = [12, 8, 6];
export const WALL_TOWER = { radius: 5.5, height: 61 }; // radius at the eaves
export const wallTowers = (rings) =>
  rings.flatMap(({ wallRadius }, i) => {
    const n = TOWERS_ON[i % TOWERS_ON.length];
    const step = (Math.PI * 2) / WAYPOINTS_PER_WALL;
    return Array.from({ length: n }, (_, k) => ({
      at: polar(wallRadius + 6, (Math.round((k * WAYPOINTS_PER_WALL) / n) + 0.5) * step),
      yaw: k * 1.3,
    }));
  });

// The lowest the chase camera may sit: over a wall it stays above the walk's
// roof, easing off either side, so a dipping swing never drags it inside.
const WALK = 3.6; // how far the roofed walk juts out on the town side
export function cameraFloor([x, , z], radii = WALL.radii) {
  let floor = 0.6;
  for (const R of radii) {
    const off = Math.hypot(x, z) - R;
    const outside = Math.max(0, off - WALL.thickness / 2 - 1.5, -off - WALL.thickness / 2 - WALK);
    floor = Math.max(floor, WALL.height + 2.4 - outside * outside * 1.5);
  }
  return floor;
}

const box = (center, half, height, base = 0) => ({
  kind: "box",
  min: [center[0] - half[0], base, center[2] - half[1]],
  max: [center[0] + half[0], base + height, center[2] + half[1]],
});

export function layoutWorld(bands, seed = SEED) {
  const radii = WALL.radii.slice(0, bands.length);
  const colliders = [{ kind: "ground", radius: GROUND_RADIUS }];
  const anchors = [];
  const add = (collider) => colliders.push(collider) - 1;

  const rings = radii.map((wallRadius, index) => {
    const collider = add({
      kind: "wall",
      radius: wallRadius,
      thickness: WALL.thickness,
      height: WALL.height,
    });
    for (let k = 0; k < WAYPOINTS_PER_WALL; k++) {
      const angle = (k / WAYPOINTS_PER_WALL) * Math.PI * 2;
      anchors.push({
        id: `wall-${index}-${k}`,
        kind: "wall",
        ring: index,
        angle,
        position: polar(wallRadius, angle, WALL.height + ANCHOR_LIFT),
        collider,
      });
    }
    return { index, wallRadius, wallHeight: WALL.height, wallThickness: WALL.thickness };
  });

  // Landmarks: radial midpoint of each ring, evenly spread, rings offset by
  // half a slot so neighbouring rings' markers don't line up.
  const landmarks = [];
  bands.forEach((band, ring) => {
    const titled = band.entries.filter((entry) => entry.title);
    const inner = radii[ring + 1];
    const r = inner === undefined ? radii[ring] * 0.5 : (radii[ring] + inner) / 2;
    const slot = (Math.PI * 2) / Math.max(titled.length, 1);
    const { model, height } = MODELS[ring % MODELS.length];
    titled.forEach((entry, i) => {
      const slug = slugify(entry.title);
      const angle = (ring * 0.5 + 0.5) * slot + i * slot;
      const position = polar(r, angle);
      const collider = add(box(position, [LANDMARK_HALF, LANDMARK_HALF], height));
      const anchorId = `flag-${slug}`;
      anchors.push({
        id: anchorId,
        kind: "flag",
        position: [position[0] + LANDMARK_HALF - FLAG_INSET, height + FLAG_HEIGHT, position[2] + LANDMARK_HALF - FLAG_INSET],
        collider,
      });
      landmarks.push({
        slug,
        title: entry.title,
        ring,
        model,
        angle,
        view: viewAlong(angle, inner === undefined),
        position,
        pad: { center: [position[0], height, position[2]], halfSize: LANDMARK_HALF, top: height },
        collider,
        anchorId,
      });
    });
  });

  // Start field: outside the outer wall at θ = 0, facing the centre.
  const start = { position: [radii[0] + START_OUT, 0.5, 0], facing: Math.PI / 2 };
  const boardCenter = [radii[0] + START_OUT, 0, 10];
  const board = {
    position: boardCenter,
    pad: { center: [boardCenter[0], 0.5, boardCenter[2]], halfSize: 3, top: 0.5 },
    collider: add(box(boardCenter, [3, 3], 0.5)),
  };

  add(box(KEEP.position, [KEEP.half, KEEP.half], KEEP.height));

  // Titans, then houses, each kept clear of what's already placed.
  const taken = landmarks.map((l) => ({ at: l.position, half: LANDMARK_HALF, gap: 12 }));
  taken.push({ at: start.position, half: 0, gap: 10 }, { at: boardCenter, half: 3, gap: 10 });
  taken.push({ at: KEEP.position, half: KEEP.half * Math.SQRT2, gap: 3 });
  const clear = (at, half, gap) =>
    taken.every((t) => Math.hypot(at[0] - t.at[0], at[2] - t.at[2]) > half + t.half + Math.max(gap, t.gap));
  const wallClear = (at, half, gap) =>
    radii.every((R) => Math.abs(radiusOf(at) - R) > WALL.thickness / 2 + half + gap);

  const titans = [];
  const titanRand = mulberry32(seed + 2);
  if (radii.length > 1) {
    for (let n = 0; n < 3; n++) {
      for (let tries = 0; tries < 20; tries++) {
        const at = polar(radii[1] + 20 + titanRand() * (radii[0] - radii[1] - 40), titanRand() * Math.PI * 2);
        if (!clear(at, TITAN.half, 20) || !wallClear(at, TITAN.half, 20)) continue;
        const collider = add(box(at, [TITAN.half, TITAN.half], TITAN.height));
        const anchorIds = [`titan-${n}-l`, `titan-${n}-r`];
        const right = [Math.sin(angleOf(at)), 0, Math.cos(angleOf(at))];
        anchorIds.forEach((id, side) => {
          const s = side ? 4 : -4;
          anchors.push({
            id,
            kind: "titan",
            position: [at[0] + right[0] * s, TITAN.height - 2, at[2] + right[2] * s],
            collider,
          });
        });
        taken.push({ at, half: TITAN.half, gap: 10 });
        titans.push({ position: at, collider, anchorIds });
        break;
      }
    }
  }

  const houses = [];
  const place = (ring, rand, kind) => {
    const R = radii[ring];
    const innerR = radii[ring + 1] ?? 0;
    for (let tries = 0; tries < 20; tries++) {
      const tower = kind === "tower";
      const w = tower ? 6 : 7 + rand() * 4;
      const d = tower ? 6 : 7 + rand() * 4;
      const height = tower ? 24 + rand() * 6 : rand() < 0.6 ? 9 + rand() * 4 : 13 + rand() * 6;
      const yaw = Math.floor(rand() * 4) * (Math.PI / 2);
      const half = Math.hypot(w, d) / 2;
      const lo = innerR ? innerR + WALL.thickness / 2 + 8 + half : 0;
      const hi = R - WALL.thickness / 2 - 8 - half;
      if (hi <= lo) return;
      const r = Math.sqrt(lo * lo + rand() * (hi * hi - lo * lo));
      const at = polar(r, rand() * Math.PI * 2);
      if (!clear(at, half, 1.2)) continue;
      const swap = Math.round(yaw / (Math.PI / 2)) % 2 === 1;
      const halfXZ = swap ? [d / 2, w / 2] : [w / 2, d / 2];
      const collider = add(box(at, halfXZ, height));
      const anchorId = `roof-${houses.length}`;
      anchors.push({ id: anchorId, kind: "roof", position: [at[0], height + 1, at[2]], collider });
      taken.push({ at, half, gap: 1.2 });
      houses.push({ kind, position: at, size: [w, height, d], yaw, ring, collider, anchorId });
      return;
    }
  };
  radii.forEach((R, ring) => {
    const rand = mulberry32(seed + 10 + ring);
    for (let n = 0; n < (TOWERS[ring] ?? 0); n++) place(ring, rand, "tower");
    for (let n = 0; n < (HOUSES[ring] ?? 0); n++) place(ring, rand, "house");
  });

  // Decoration with no colliders.
  const treeRand = mulberry32(seed + 3);
  const filler = [];
  for (let n = 0; n < 90; n++) {
    const at = polar(20 + treeRand() * 300, treeRand() * Math.PI * 2);
    if (!wallClear(at, 2, 2) || !clear(at, 2, 3)) continue;
    filler.push({ kind: "tree", position: at, rotation: 0, scale: 0.8 + treeRand() * 0.8 });
  }

  // Farmsteads beyond the walls: two or three buildings round a fenced yard,
  // off the road and well apart. Decoration only: guided travel never goes there.
  const farmRand = mulberry32(seed + 5);
  const farms = [];
  const onLane = (at, pad) => at[0] > 0 && Math.abs(at[2]) < pad + Math.max(0, at[0] - 260) * 0.15 && at[0] < 520;
  for (let tries = 0; tries < 200 && farms.length < FARMS; tries++) {
    const at = polar(320 + farmRand() * 400, farmRand() * Math.PI * 2);
    const yard = 16 + farmRand() * 8;
    if (onLane(at, 60) || farms.some((f) => Math.hypot(f.position[0] - at[0], f.position[2] - at[2]) < 80)) continue;
    const yaw = farmRand() * Math.PI * 2;
    const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
    const buildings = [[-yard * 0.4, -yard * 0.35], [yard * 0.45, -yard * 0.3], [0, yard * 0.45]]
      .slice(0, 2 + Math.floor(farmRand() * 2))
      .map(([dx, dz], k) => ({
        position: [at[0] + dx * c + dz * s, 0, at[2] - dx * s + dz * c],
        yaw: yaw + (k % 2) * (Math.PI / 2),
        scale: 0.7 + farmRand() * 0.3,
      }));
    farms.push({ position: at, yaw, yard, buildings });
  }

  // Trees outside the walls: loose in the near field, in clumps beyond, never
  // on the road, between the start and the gate, or in a farmyard.
  const woodRand = mulberry32(seed + 4);
  const woods = [];
  while (woods.length < WOODS) {
    const near = woods.length < 40;
    const [cx, , cz] = polar(near ? 285 + woodRand() * 150 : 330 + woodRand() * 560, woodRand() * Math.PI * 2);
    const clump = near ? 1 : 4 + Math.floor(woodRand() * 12);
    for (let k = 0; k < clump; k++) {
      const at = [cx + (woodRand() - 0.5) * 34 * (clump > 1), 0, cz + (woodRand() - 0.5) * 34 * (clump > 1)];
      const scale = 0.9 + woodRand() * 0.9;
      const lane = at[0] > 0 && Math.abs(at[2]) < 24 + Math.max(0, at[0] - 260) * 0.12 && at[0] < 470;
      const inYard = farms.some((f) => Math.hypot(f.position[0] - at[0], f.position[2] - at[2]) < f.yard + 8);
      if (lane || inYard || radiusOf(at) < 276) continue;
      woods.push({ position: at, scale });
    }
  }

  const world = { rings, landmarks, board, anchors, colliders, houses, titans, filler, woods, farms, start };
  return { ...world, solids: solidsOf(world) };
}

// What the scout has to clear, as the models are drawn: each is a footprint
// (turned by yaw) and the height of its highest point, chimneys, spires and
// set pieces included. The colliders above only say where things may stand.
const BODY = 0.5; // the scout's half width
function solidsOf({ landmarks, board, houses, titans, filler, rings }) {
  const solids = [];
  const add = ([x, , z], hx, hz, top, yaw = 0, [dx, dz] = [0, 0]) => {
    const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
    solids.push({ x: x + dx * c + dz * s, z: z - dx * s + dz * c, hx: hx + BODY, hz: hz + BODY, c, s, top });
  };
  add(KEEP.position, 10.5, 10.5, 73);
  add(board.position, 1.3, 2.8, 5, 0, [-2, 0]);
  for (const t of titans) add(t.position, 4.2, 4.2, 25, Math.atan2(t.position[0], t.position[2]));
  for (const { at } of wallTowers(rings)) solids.push({ x: at[0], z: at[2], round: WALL_TOWER.radius + BODY, top: WALL_TOWER.height + 2 });
  for (const h of houses) {
    const [w, H, d] = h.size;
    if (h.kind === "tower") add(h.position, 3.7, 3.7, H * 1.61, h.yaw);
    else add(h.position, w * 0.66, d * 0.65, H * (H < 13 ? 1.8 : 1.54), h.yaw);
  }
  for (const f of filler) add(f.position, 3.9 * f.scale, 3.9 * f.scale, 12.5 * f.scale);
  for (const { position, pad, view } of landmarks) {
    const rim = pad.top > 20 ? 5 : 2.8; // battlements and corner turrets
    for (const side of [-1, 1]) {
      add(position, 1.7, 9.4, pad.top + rim, 0, [side * 7.7, 0]);
      add(position, 9.4, 1.7, pad.top + rim, 0, [0, side * 7.7]);
    }
    add(position, 0.2, 0.2, pad.top + FLAG_HEIGHT, 0, [LANDMARK_HALF - FLAG_INSET, LANDMARK_HALF - FLAG_INSET]);
    add([position[0], 0, position[2]], 5.6, 2.3, pad.top + 7.7, view, [0, -4.7]); // the set piece
    add(position, 7, 7, pad.top);
  }
  return solids;
}

// The height of whatever stands at (x, z): a wall with its parapet and walk,
// or a building. 0 is open ground.
export function roofAt(world, x, z) {
  let top = 0;
  const r = Math.hypot(x, z);
  for (const { wallRadius: R, wallHeight } of world.rings)
    if (r > R - 6.3 - BODY && r < R + 4.5 + BODY) top = wallHeight + 1.3;
  for (const o of world.solids) {
    if (o.top <= top) continue;
    const [dx, dz] = [x - o.x, z - o.z];
    const over = o.round ? Math.hypot(dx, dz) < o.round : Math.abs(dx * o.c - dz * o.s) < o.hx && Math.abs(dx * o.s + dz * o.c) < o.hz;
    if (over) top = o.top;
  }
  return top;
}

// Where a sign goes on screen, in pixels: one that would cover the scout
// (head to feet, near their column) moves to just above the head.
export function liftSign([x, y], headX, head, feet) {
  const covers = Math.abs(x - headX) < 130 && y > head - 40 && y < feet + 24;
  return [x, covers ? head - 40 : y];
}

// The camera's field of view: 68°, or wider on a narrow screen, so a phone
// still sees both ends of a landmark's set piece (5.4 m each way, 11 m off).
export const fovFor = (aspect) => Math.min(95, Math.max(68, (2 * Math.atan(0.5 / aspect) * 180) / Math.PI));
