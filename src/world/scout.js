// The scout's geometry: an original cartoon Kevin in a slate coat, boots and
// a hooded cloak. Pure three.js maths (no canvas), so it runs in node tests.
// Units are metres, built around the hips; the front is -z. Each joint's
// pieces carry vertex colours and merge into one mesh.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const C = {
  coat: "#4a5a70",
  coatDark: "#35425a",
  shirt: "#eadfc9",
  trousers: "#3b3636",
  leather: "#8a5a38",
  boot: "#4a3026",
  sole: "#231a17",
  glove: "#5d4030",
  brass: "#c99a4a",
  steel: "#a9afb5",
  steelDark: "#565c64",
  hair: "#1f1c20",
  hairLight: "#302c33",
  skin: "#e9c4a0",
  cloak: "#35532f",
  cloakDark: "#263f24",
  trim: "#e6d5b0",
};

// Joint positions, shared with Character. HEAD, SHOULDER and HIP are from the
// root; ELBOW and KNEE hang from the joint above.
export const HEAD = [0, 0.78, 0];
export const SHOULDER = [0.195, 0.5, 0];
export const ELBOW = -0.27;
export const HIP = [0.088, -0.02, 0];
export const KNEE = -0.43;
export const CAPE_AT = [0, 0.57, 0.01];
// Where the cables leave and the gas vents, on the +x side.
export const NOZZLE = [0.255, 0.05, 0.08];
export const VENT = [0.16, -0.13, 0.19];

const TAU = Math.PI * 2;
const rad = (deg) => (deg * Math.PI) / 180;

// A surface from a grid function at(u, v) → [x, y, z], u and v in 0..1.
function surface(at, nu, nv, color, closed = false) {
  const position = [];
  const index = [];
  const columns = closed ? nu : nu + 1;
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i < columns; i++) position.push(...at(i / nu, j / nv));
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * columns + i;
      const b = j * columns + ((i + 1) % columns);
      index.push(a, b, a + columns, b, b + columns, a + columns);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return paint(g, color);
}

function paint(g, color) {
  g.deleteAttribute("uv"); // merged pieces must share the same attributes
  const c = new THREE.Color(color);
  const colors = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < colors.length; i += 3) c.toArray(colors, i);
  g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return g;
}

const ball = (at, scale, color) =>
  paint(
    new THREE.SphereGeometry(1, 14, 10).scale(...scale).translate(...at),
    color
  );
const rod = (r1, r2, length, color) =>
  paint(new THREE.CylinderGeometry(r1, r2, length, 16), color);

// Body shapes are stacks of oval rings [y, rx, rz, z offset, x offset],
// smoothed between the given keys.
function rings(keys, sub = 5) {
  const out = [];
  const spline = (a, b, c, d, t) =>
    0.5 *
    (2 * b +
      (c - a) * t +
      (2 * a - 5 * b + 4 * c - d) * t * t +
      (3 * b - a - 3 * c + d) * t * t * t);
  const key = (i) => keys[Math.max(0, Math.min(keys.length - 1, i))];
  for (let i = 0; i < keys.length - 1; i++)
    for (let s = 0; s < sub; s++)
      out.push(
        [0, 1, 2, 3, 4].map((n) =>
          spline(...[-1, 0, 1, 2].map((o) => key(i + o)[n] ?? 0), s / sub)
        )
      );
  out.push([0, 1, 2, 3, 4].map((n) => key(keys.length - 1)[n] ?? 0));
  return out;
}

const onRing = ([y, rx, rz, z, x], a, off = 0) => [
  x + Math.sin(a) * (rx + off),
  y,
  z - Math.cos(a) * (rz + off),
];

// A closed body through the keys, with flat ends.
function loft(keys, color, segments = 22) {
  const r = rings(keys);
  const flat = ([y, , , z, x]) => [y, 0, 0, z, x];
  const all = [flat(r[0]), ...r, flat(r.at(-1))];
  return surface(
    (u, v) => onRing(all[Math.round(v * (all.length - 1))], u * TAU),
    segments,
    all.length - 1,
    color,
    true
  );
}

// The point on a body at angle a (0 front, 90° +x, 180° back) and height y.
function skinOf(keys) {
  const r = rings(keys, 8);
  return (a, y, off = 0) => {
    let i = 0;
    while (i < r.length - 2 && r[i + 1][0] < y) i++;
    const t = THREE.MathUtils.clamp(
      (y - r[i][0]) / (r[i + 1][0] - r[i][0]),
      0,
      1
    );
    const p = onRing(
      r[i].map((n, k) => n + (r[i + 1][k] - n) * t),
      a,
      off
    );
    p[1] = y;
    return p;
  };
}

// A raised strap round a body, `height` tall, following y(angle).
const strap = (skin, y, height, off, color) =>
  surface(
    (u, v) =>
      skin(
        u * TAU,
        y(u * TAU) + (v - 0.5) * height,
        v === 0 || v === 1 ? 0 : off
      ),
    48,
    3,
    color,
    true
  );

// --- Torso, coat, straps, hood and gear (one mesh on the root) ---

const TORSO = [
  [-0.1, 0.135, 0.1],
  [-0.02, 0.146, 0.106],
  [0.09, 0.128, 0.094],
  [0.22, 0.15, 0.108],
  [0.36, 0.178, 0.12, -0.004],
  [0.46, 0.186, 0.112],
  [0.52, 0.16, 0.095, 0.004],
  [0.56, 0.1, 0.078, 0.008],
  [0.6, 0.06, 0.06, 0.01],
];
const torso = skinOf(TORSO);

function bodyGeometry() {
  const parts = [
    loft(TORSO, C.coat, 28),
    // Shirt at the open neck, then the coat's front edge and buttons.
    surface(
      (u, v) => torso((u - 0.5) * (0.15 + 0.85 * v), 0.42 + v * 0.17, 0.005),
      8,
      8,
      C.shirt
    ),
    surface(
      (u, v) => torso(0.1 + (u - 0.5) * 0.14, -0.08 + v * 0.5, 0.006),
      3,
      14,
      C.coatDark
    ),
    ...[0.17, 0.25, 0.33].map((y) =>
      ball(torso(0.1, y, 0.008), [0.011, 0.011, 0.006], C.brass)
    ),
    // Stand collar, open at the front.
    surface(
      (u, v) => {
        const a = rad(28 + u * 304);
        return [
          Math.sin(a) * (0.078 - 0.014 * v),
          0.55 + v * 0.07,
          0.01 - Math.cos(a) * (0.076 - 0.012 * v),
        ];
      },
      24,
      3,
      C.coatDark
    ),
    paint(
      new THREE.CylinderGeometry(0.046, 0.052, 0.15, 16).translate(
        0,
        0.62,
        0.01
      ),
      C.skin
    ),
    // Belt with a buckle, and one satchel strap from shoulder to hip.
    strap(torso, () => 0.07, 0.05, 0.012, C.leather),
    paint(
      new THREE.TorusGeometry(0.024, 0.006, 6, 14).translate(
        ...torso(0, 0.07, 0.016)
      ),
      C.brass
    ),
    strap(torso, (a) => 0.3 - 0.2 * Math.sin(a), 0.036, 0.01, C.leather),
  ];

  // The cloak's shoulder mantle, its trim, and the clasp that closes it.
  const mantle = (a, v, off = 0) => {
    const spread = Math.sin(v * Math.PI * 0.5);
    return [
      Math.sin(a) * (0.088 + 0.212 * spread + off),
      0.6 - 0.18 * v ** 2.6,
      0.012 - Math.cos(a) * (0.084 + 0.105 * spread + off),
    ];
  };
  const open = (u, v) => rad(16 + 16 * v + u * (328 - 32 * v));
  parts.push(
    surface((u, v) => mantle(open(u, v), v), 40, 8, C.cloak),
    surface(
      (u, v) => mantle(open(u, 0.86 + v * 0.14), 0.86 + v * 0.14, 0.004),
      40,
      2,
      C.trim
    ),
    ball([0, 0.56, -0.088], [0.02, 0.02, 0.01], C.brass),
    paint(
      new THREE.CylinderGeometry(0.006, 0.006, 0.09, 6)
        .rotateZ(Math.PI / 2)
        .translate(0, 0.562, -0.082),
      C.brass
    )
  );

  // The hood, rolled down: a soft roll round the neck, heavy at the back,
  // over a drooping point.
  const roll = (u, v) => {
    const a = rad(38 + u * 284);
    const back = Math.sin(u * Math.PI);
    const r = 0.016 + 0.034 * back;
    const b = v * TAU;
    const out = 0.088 + 0.032 * back + Math.cos(b) * r;
    return [
      Math.sin(a) * out,
      0.595 + 0.012 * back + Math.sin(b) * r * 0.8,
      0.012 - Math.cos(a) * out,
    ];
  };
  parts.push(
    surface(roll, 28, 10, C.cloak),
    loft(
      [
        [0.4, 0.004, 0.004, 0.2],
        [0.44, 0.045, 0.02, 0.192],
        [0.52, 0.105, 0.04, 0.165],
        [0.59, 0.115, 0.045, 0.12],
        [0.615, 0.08, 0.025, 0.1],
      ],
      C.cloakDark
    )
  );

  // The winch: a steel drum with brass rims across the small of the back.
  parts.push(
    rod(0.066, 0.066, 0.19, C.steelDark)
      .rotateZ(Math.PI / 2)
      .translate(0, 0.07, 0.135)
  );
  for (const x of [-0.095, 0, 0.095])
    parts.push(
      rod(0.074, 0.074, 0.02, C.brass)
        .rotateZ(Math.PI / 2)
        .translate(x, 0.07, 0.135)
    );
  for (const s of [-1, 1]) {
    // A round upright tank behind each hip, its strap, and a cable nozzle.
    parts.push(
      paint(
        new THREE.CapsuleGeometry(0.05, 0.13, 6, 16).translate(
          s * VENT[0],
          -0.02,
          VENT[2]
        ),
        C.steel
      ),
      rod(0.054, 0.054, 0.024, C.brass).translate(s * VENT[0], 0.02, VENT[2]),
      rod(0.022, 0.03, 0.04, C.steelDark).translate(
        s * VENT[0],
        -0.13,
        VENT[2]
      ),
      ball([s * 0.175, 0.055, 0.075], [0.04, 0.04, 0.045], C.steelDark),
      rod(0.014, 0.026, 0.06, C.brass)
        .rotateZ(-s * Math.PI * 0.5)
        .translate(s * (NOZZLE[0] - 0.025), NOZZLE[1], NOZZLE[2])
    );
  }
  return parts;
}

// --- Head: a face mesh with UVs for the painted face, and the hair ---

const HEAD_RINGS = [
  [-0.136, 0.022, 0.02, -0.052],
  [-0.122, 0.046, 0.044, -0.042],
  [-0.085, 0.076, 0.082, -0.016],
  [-0.035, 0.095, 0.104, -0.002],
  [0.03, 0.104, 0.116, 0.004],
  [0.085, 0.098, 0.112, 0.008],
  [0.125, 0.07, 0.082, 0.01],
  [0.15, 0.012, 0.014, 0.01],
];
const head = skinOf(HEAD_RINGS);

// The face is painted straight on the head, projected from the front. FACE is
// the size in metres of the square the texture covers.
export const FACE = 0.3;
function faceGeometry() {
  const g = loft(HEAD_RINGS, "#ffffff", 40);
  const p = g.attributes.position;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const front = p.getZ(i) < 0.01; // the rest samples plain skin at the edge
    uv[i * 2] = front ? 0.5 + p.getX(i) / FACE : p.getX(i) < 0 ? 0.02 : 0.98;
    uv[i * 2 + 1] = 0.5 + p.getY(i) / FACE;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}

// A broad lock lying along the head through three [angle°, y, lift] points.
function lock(from, via, to, width, color = C.hair) {
  const [a, b, c] = [from, via, to].map(
    ([deg, y, lift]) => new THREE.Vector3(...head(rad(deg), y, lift))
  );
  const curve = new THREE.QuadraticBezierCurve3(
    a,
    b.multiplyScalar(2).sub(a.clone().add(c).multiplyScalar(0.5)),
    c
  );
  const centre = new THREE.Vector3(0, 0, 0.01);
  return surface(
    (u, v) => {
      const p = curve.getPoint(v);
      const out = p.clone().sub(centre).normalize();
      const side = curve.getTangent(v).cross(out).normalize();
      const w =
        width *
        Math.max(0, 1 - v ** 2.2) ** 0.75 *
        (0.55 + 0.45 * Math.min(1, v * 4));
      return p
        .addScaledVector(side, Math.cos(u * TAU) * w)
        .addScaledVector(out, Math.sin(u * TAU) * w * 0.34)
        .toArray();
    },
    12,
    18,
    color,
    true
  );
}

function hairGeometry() {
  // Hairline height by angle: forehead, above the ears, down to the nape.
  const hairline = (a) => {
    const back = (1 - Math.cos(a)) / 2;
    return 0.078 - 0.15 * THREE.MathUtils.smoothstep(back, 0.25, 0.85);
  };
  const cap = surface(
    (u, v) => {
      const a = u * TAU;
      const low = hairline(a);
      return head(
        a,
        0.15 - (0.15 - low) * v,
        0.022 * Math.sqrt(1 - v * v * 0.9)
      ).map((n, i) => (i === 1 ? n + 0.022 * (1 - v) : n));
    },
    36,
    12,
    C.hair,
    true
  );
  return [
    cap,
    ...[-1, 1].map((s) =>
      ball([s * 0.1, -0.02, 0.018], [0.014, 0.03, 0.02], C.skin)
    ),
    ball(head(0, -0.042, 0), [0.011, 0.02, 0.015], C.skin), // nose
    // Fringe: parted on the +x side and swept across the forehead.
    lock([32, 0.135, 0.014], [2, 0.112, 0.03], [-30, 0.05, 0.012], 0.036),
    lock(
      [25, 0.14, 0.018],
      [-22, 0.115, 0.034],
      [-56, 0.035, 0.012],
      0.04,
      C.hairLight
    ),
    lock([20, 0.143, 0.016], [-50, 0.115, 0.032], [-82, 0.005, 0.01], 0.042),
    lock([30, 0.128, 0.012], [14, 0.1, 0.022], [-4, 0.056, 0.01], 0.026),
    lock([36, 0.138, 0.014], [58, 0.105, 0.026], [68, 0.025, 0.01], 0.036),
    lock(
      [44, 0.14, 0.014],
      [84, 0.1, 0.026],
      [92, 0.0, 0.01],
      0.038,
      C.hairLight
    ),
    // Crown and back: overlapping layers falling to the nape.
    lock([60, 0.147, 0.02], [130, 0.11, 0.032], [128, -0.03, 0.014], 0.05),
    lock([-60, 0.147, 0.02], [-125, 0.11, 0.032], [-122, -0.03, 0.014], 0.05),
    lock(
      [120, 0.148, 0.022],
      [165, 0.1, 0.034],
      [158, -0.05, 0.016],
      0.052,
      C.hairLight
    ),
    lock([-110, 0.148, 0.022], [-160, 0.1, 0.034], [-150, -0.06, 0.016], 0.052),
    lock([180, 0.148, 0.02], [185, 0.09, 0.036], [180, -0.075, 0.014], 0.05),
  ];
}

// --- Limbs, for the +x side; the -x side is mirrored ---

const upperArm = () => [
  loft(
    [
      [-0.3, 0.034, 0.036],
      [-0.24, 0.045, 0.047],
      [-0.12, 0.052, 0.056],
      [-0.02, 0.062, 0.064],
      [0.035, 0.05, 0.052],
      [0.058, 0.012, 0.012],
    ],
    C.coat
  ),
];

function forearm() {
  const parts = [
    loft(
      [
        [-0.2, 0.037, 0.04],
        [-0.12, 0.046, 0.048],
        [-0.03, 0.047, 0.05],
        [0.025, 0.036, 0.038],
        [0.04, 0.008, 0.008],
      ],
      C.coat
    ),
    loft(
      [
        [-0.225, 0.049, 0.052],
        [-0.165, 0.046, 0.049],
      ],
      C.coatDark
    ),
    // Gloved hand closed round the grip.
    loft(
      [
        [-0.262, 0.026, 0.032],
        [-0.23, 0.028, 0.034],
        [-0.2, 0.034, 0.036],
      ],
      C.glove
    ),
    ball([0.006, -0.278, -0.004], [0.026, 0.036, 0.042], C.glove),
    rod(0.016, 0.016, 0.15, C.leather)
      .rotateX(Math.PI / 2)
      .translate(-0.016, -0.292, -0.012),
    rod(0.02, 0.02, 0.018, C.brass)
      .rotateX(Math.PI / 2)
      .translate(-0.016, -0.292, -0.092),
    rod(0.02, 0.02, 0.018, C.brass)
      .rotateX(Math.PI / 2)
      .translate(-0.016, -0.292, 0.066),
    paint(
      new THREE.CapsuleGeometry(0.011, 0.03, 4, 8)
        .rotateX(0.9)
        .translate(-0.026, -0.268, -0.034),
      C.glove
    ),
  ];
  for (let i = 0; i < 4; i++)
    parts.push(
      paint(
        new THREE.TorusGeometry(0.021, 0.0105, 6, 10, Math.PI * 1.3)
          .rotateZ(-Math.PI * 0.9)
          .translate(-0.014, -0.293, -0.036 + i * 0.019),
        C.glove
      )
    );
  return parts;
}

const thigh = () => [
  loft(
    [
      [-0.46, 0.05, 0.054],
      [-0.38, 0.058, 0.062],
      [-0.2, 0.074, 0.08],
      [-0.1, 0.066, 0.076],
    ],
    C.trousers
  ),
  // The coat's skirt, split between the legs, so it moves with each thigh.
  loft(
    [
      [-0.25, 0.104, 0.122, 0, 0.012],
      [-0.14, 0.096, 0.114, 0, 0.008],
      [-0.03, 0.082, 0.104],
      [0.04, 0.06, 0.08],
    ],
    C.coat
  ),
  loft(
    [
      [-0.258, 0.107, 0.125, 0, 0.012],
      [-0.228, 0.105, 0.123, 0, 0.012],
    ],
    C.coatDark
  ),
];

// Soles sit at -0.95 from the root: 0.45 m plus the 0.5 m a pad adds.
const shin = () => [
  loft(
    [
      [-0.12, 0.054, 0.058],
      [-0.04, 0.056, 0.06, -0.004],
      [0.03, 0.05, 0.054],
      [0.05, 0.02, 0.02],
    ],
    C.trousers
  ),
  loft(
    [
      [-0.46, 0.04, 0.048, -0.004],
      [-0.36, 0.039, 0.044],
      [-0.22, 0.056, 0.062, 0.01],
      [-0.1, 0.06, 0.064, 0.004],
      [-0.06, 0.063, 0.067],
    ],
    C.boot
  ),
  loft(
    [
      [-0.12, 0.066, 0.071],
      [-0.055, 0.071, 0.076],
    ],
    C.leather
  ),
  // Foot and sole: lofted heel to toe, then laid flat.
  loft(
    [
      [-0.062, 0.02, 0.02, 0.026],
      [-0.045, 0.038, 0.04, 0.036],
      [0.02, 0.043, 0.045, 0.04],
      [0.09, 0.048, 0.033, 0.028],
      [0.15, 0.04, 0.024, 0.02],
      [0.176, 0.014, 0.012, 0.012],
    ],
    C.boot
  )
    .rotateX(-Math.PI / 2)
    .translate(0, -0.482, 0),
  loft(
    [
      [-0.068, 0.026, 0.01],
      [-0.045, 0.041, 0.01],
      [0.02, 0.044, 0.01],
      [0.09, 0.052, 0.01],
      [0.15, 0.044, 0.01],
      [0.182, 0.016, 0.01],
    ],
    C.sole
  )
    .rotateX(-Math.PI / 2)
    .translate(0, -0.49, 0),
];

// Mirroring turns every triangle inside out, so swap two corners to turn it
// back; otherwise the left side is lit from the wrong direction.
function mirrored(source) {
  const g = source.clone().scale(-1, 1, 1);
  const index = g.index.array;
  for (let i = 0; i < index.length; i += 3)
    [index[i], index[i + 1]] = [index[i + 1], index[i]];
  return g;
}

export function scoutGeometry() {
  const merge = (parts) => mergeGeometries(parts);
  const right = {
    arm: merge(upperArm()),
    elbow: merge(forearm()),
    leg: merge(thigh()),
    knee: merge(shin()),
  };
  return {
    body: merge(bodyGeometry()),
    face: faceGeometry(),
    hair: merge(hairGeometry()),
    armR: right.arm,
    elbowR: right.elbow,
    legR: right.leg,
    kneeR: right.knee,
    armL: mirrored(right.arm),
    elbowL: mirrored(right.elbow),
    legL: mirrored(right.leg),
    kneeL: mirrored(right.knee),
  };
}

// --- The cloak ---

const CAPE_LENGTH = 0.92;

// Curved round the shoulders, with folds that deepen toward a two-tailed hem.
export function capeGeometry() {
  const nu = 40;
  const nv = 20;
  const g = surface(
    (u, v) => {
      const s = u * 2 - 1;
      const a = s * rad(98 - 12 * v);
      const fold = 0.016 * v * Math.cos(a * 11);
      const ease = 1 - (1 - v) ** 2;
      const tail = 0.13 * (1 - Math.abs(Math.abs(s) * 2 - 1)) * v ** 3;
      return [
        Math.sin(a) * (0.2 + 0.17 * ease + fold),
        -CAPE_LENGTH * v - tail - 0.05 * Math.abs(s) * (1 - v),
        Math.cos(a) * (0.11 + 0.2 * ease + fold),
      ];
    },
    nu,
    nv,
    "#ffffff"
  );
  const uv = [];
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) uv.push(i / nu, 1 - j / nv);
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.userData.base = g.attributes.position.array.slice();
  return g;
}

// Hang with a slight sway at rest; stream out behind at speed.
export function updateCape(mesh, speed, time) {
  const g = mesh.geometry;
  const base = g.userData.base;
  const pos = g.attributes.position.array;
  const stream = Math.min(1, speed / 25);
  for (let i = 0; i < pos.length; i += 3) {
    const v = Math.min(1, -base[i + 1] / CAPE_LENGTH); // 0 at the shoulders, 1 at the hem
    const flutter =
      Math.sin(time * (2 + 13 * stream) - v * 6 + base[i] * 8) *
      v *
      (0.012 + 0.07 * stream);
    pos[i] = base[i] * (1 + 0.15 * v * stream);
    pos[i + 1] = base[i + 1] * (1 - 0.6 * stream) + flutter * 0.4;
    pos[i + 2] = base[i + 2] + v * CAPE_LENGTH * 0.8 * stream + flutter;
  }
  g.attributes.position.needsUpdate = true;
  g.computeVertexNormals();
}
