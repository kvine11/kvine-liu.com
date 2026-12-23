// The town and the land it stands on. Buildings, trees and giants are our own
// Blender models (scripts/world-models.py); the walls and terrain are built
// here. Every solid matches the extents in the layout data, so the art can't
// change where guided travel goes or lands.
import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { FLAG_INSET, KEEP, polar, wallTowers } from "./layout";
import { useTown } from "./models";
import { toon } from "./paint";
import { glow } from "./glow";
import { PALETTE } from "./palette";
import { THEMES } from "./themes";
import { cobbles, fbm, lettering, repeated, stone, stoneNormal, tiles, tilesNormal } from "./textures";

const memo = new Map();
const once = (key, make) => {
  if (!memo.has(key)) memo.set(key, make());
  return memo.get(key);
};

const stoneMat = (rx, ry, tint = "#ffffff") =>
  once(`stone-${rx.toFixed(2)}-${ry.toFixed(2)}-${tint}`, () =>
    toon({ color: tint, map: repeated(stone(), rx, ry), normalMap: repeated(stoneNormal(), rx, ry), normalScale: RELIEF, look: "streak", mottle: 0.12, side: THREE.DoubleSide })
  );
// The walls' faces: smooth, no masonry (the look paints courses and stains).
const wallMat = (tint) => once(`wall-${tint}`, () => toon({ color: tint, look: "wall", mottle: 0.06, side: THREE.DoubleSide }));
// How strongly the painted relief catches the light.
const RELIEF = new THREE.Vector2(1, 1);
const TILE_RELIEF = new THREE.Vector2(0.8, 0.8);
const plain = (color, extra = {}) =>
  once(`plain-${color}-${JSON.stringify(extra)}`, () => toon({ color, mottle: 0.2, ...extra }));

// What the models' material slots become in the scene.
const SLOTS = {
  body: () => once("body", () => toon({ vertexColors: true, mottle: 0.3, side: THREE.DoubleSide })),
  roof: () => once("roof", () => toon({ vertexColors: true, map: tiles(), normalMap: tilesNormal(), normalScale: TILE_RELIEF, mottle: 0.5, side: THREE.DoubleSide })),
  glass: () => once("glass", () => toon({ vertexColors: true, look: "glass" })),
  leaf: () => once("leaf", () => toon({ vertexColors: true, motion: "sway", mottle: 0.35, side: THREE.DoubleSide })),
};
// A material that only casts shadows, for cheap stand-ins.
const ghost = () => once("ghost", () => new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));

const Y = new THREE.Vector3(0, 1, 0);
const yawQ = (yaw) => new THREE.Quaternion().setFromAxisAngle(Y, yaw);

// A model stamped `count` times: one InstancedMesh per material slot. tints
// gives each slot its own colour per copy.
export function Instances({ model, count, place, tints = {}, materials = {}, cast = true }) {
  return Object.entries(model).map(([slot, geometry]) => (
    <Stamp
      key={slot}
      geometry={geometry}
      material={materials[slot] ?? SLOTS[slot]()}
      count={count}
      place={place}
      tint={tints[slot]}
      cast={cast && slot !== "glass"}
      glows={slot === "glass"}
    />
  ));
}
function Stamp({ geometry, material, count, place, tint, cast, receive = true, glows = false }) {
  const ref = useRef();
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      place(i, m);
      ref.current.setMatrixAt(i, m);
      if (tint) ref.current.setColorAt(i, c.set(tint(i)));
    }
    ref.current.instanceMatrix.needsUpdate = true;
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
    ref.current.computeBoundingSphere();
    if (glows) glow(ref.current);
  });
  return <instancedMesh ref={ref} args={[geometry, material, count]} castShadow={cast} receiveShadow={receive} />;
}

// Instances that skip what the camera can't see and swap to a plain model
// past FAR metres. It rewrites the matrices only when the picture changes.
const FAR = 120;
function Culled({ near, far, count, place, tints }) {
  const meshes = useRef([]);
  const all = useMemo(() => {
    const m = new THREE.Matrix4();
    return Array.from({ length: count }, (_, i) => {
      place(i, m);
      const at = new THREE.Vector3().setFromMatrixPosition(m);
      at.y += 12; // farms stand on the hills
      return { matrix: m.clone(), sphere: new THREE.Sphere(at, 16), state: -1 };
    });
    // The layout never changes after load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);
  const eye = useMemo(() => ({ frustum: new THREE.Frustum(), m: new THREE.Matrix4(), c: new THREE.Color() }), []);
  useFrame(({ camera }) => {
    eye.frustum.setFromProjectionMatrix(eye.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    let changed = false;
    for (const h of all) {
      const d = h.sphere.center.distanceTo(camera.position);
      // A little slack either side of FAR stops a house flickering between two.
      const state = !eye.frustum.intersectsSphere(h.sphere) ? 0 : d < (h.state === 1 ? FAR + 8 : FAR) ? 1 : 2;
      if (state !== h.state) [h.state, changed] = [state, true];
    }
    if (!changed) return;
    for (const { mesh, state, slot } of meshes.current) {
      let n = 0;
      all.forEach((h, i) => {
        if (h.state !== state) return;
        mesh.setMatrixAt(n, h.matrix);
        mesh.setColorAt(n++, eye.c.set(tints[slot]?.(i) ?? "#ffffff"));
      });
      mesh.count = n;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; // none until a copy is first shown
    }
  });
  const slots = [near, far].flatMap((model, i) => Object.entries(model).map(([slot, geometry]) => ({ slot, geometry, state: i + 1 })));
  return slots.map(({ slot, geometry, state }, i) => (
    <instancedMesh
      key={`${slot}-${state}`}
      ref={(mesh) => {
        if (mesh) meshes.current[i] = { mesh, state, slot };
        if (mesh && slot === "glass") glow(mesh);
      }}
      args={[geometry, SLOTS[slot](), count]}
      frustumCulled={false}
      receiveShadow
    />
  ));
}

// A model placed once.
function Model({ model, materials = {} }) {
  return Object.entries(model).map(([slot, geometry]) => (
    <mesh key={slot} ref={slot === "glass" ? glow : undefined} geometry={geometry} material={materials[slot] ?? SLOTS[slot]()} castShadow={slot !== "glass"} receiveShadow />
  ));
}

// ── Land: a flat town disc, rolling hills beyond, blue ridges at the rim ──

const smoothstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export function terrainHeight(x, z) {
  const r = Math.hypot(x, z);
  const hills = Math.max(0, fbm(x / 240 + 3, z / 240 - 7, 3) - 0.32) * 95 * smoothstep(300, 850, r) * smoothstep(265, 420, r);
  // The start field and the road to the gate stay level.
  const lane = x > 0 ? smoothstep(30, 110, Math.hypot(Math.max(0, x - 400), z)) : 1;
  const ridge = 1 - Math.abs(fbm(x / 520 + 9, z / 520 + 1, 3) * 2 - 1);
  const mountains = ridge ** 2 * 430 * smoothstep(1000, 1750, r);
  return hills * lane + mountains;
}

export function Land() {
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(3800, 3800, 260, 260);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setY(i, terrainHeight(pos.getX(i), pos.getZ(i)));
    g.computeVertexNormals();
    return g;
  }, []);
  const material = useMemo(
    () =>
      toon({
        extra: {
          key: "land",
          uniforms: { uCobbles: { value: cobbles() } },
          head: "uniform sampler2D uCobbles;\n",
          // Painted per pixel, so edges stay crisp at any distance.
          color: `
            vec2 at = vPaint.xz;
            float r = length(at);
            float big = texture2D(uNoise, at / 620.0).r;
            float mid = texture2D(uNoise, at / 95.0 + 0.3).r;
            float dab = texture2D(uNoise, at / 17.0).r;
            // Meadow: three greens laid on in broad strokes.
            vec3 c = mix(vec3(0.1, 0.2, 0.045), vec3(0.24, 0.38, 0.08), smoothstep(0.4, 0.6, big * 0.6 + mid * 0.4));
            c = mix(c, vec3(0.42, 0.48, 0.14), smoothstep(0.56, 0.68, mid * 0.7 + dab * 0.3) * 0.6);
            c *= 0.86 + 0.28 * dab;
            // Farmland: a patchwork of strips beyond the walls.
            vec2 q = mat2(0.8, 0.6, -0.6, 0.8) * at + 40.0 * (mid - 0.5);
            vec2 cell = floor(q / vec2(88.0, 56.0));
            float pick = fract(sin(dot(cell, vec2(12.99, 78.23))) * 43758.5);
            vec2 edge = abs(fract(q / vec2(88.0, 56.0)) - 0.5);
            float farm = smoothstep(480.0, 520.0, r) * (1.0 - smoothstep(880.0, 960.0, r)) * step(0.45, pick);
            float rows = 0.93 + 0.07 * sin(q.y * 1.6) * (1.0 - smoothstep(300.0, 700.0, distance(cameraPosition, vPaint)));
            vec3 crop = pick > 0.82 ? vec3(0.55, 0.42, 0.14) : pick > 0.64 ? vec3(0.27, 0.29, 0.1) : vec3(0.4, 0.29, 0.15);
            c = mix(c, crop * rows, farm * 0.8 * (1.0 - smoothstep(0.455, 0.475, max(edge.x, edge.y))));
            c = mix(c, vec3(0.09, 0.17, 0.05), farm * smoothstep(0.47, 0.49, max(edge.x, edge.y)) * 0.8);
            // Drifts of wildflowers, seen as flecks.
            float fleck = step(0.66, texture2D(uNoise, at / 1.1).r) * smoothstep(0.52, 0.62, texture2D(uNoise, at / 140.0 + 0.7).r);
            c = mix(c, vec3(0.62, 0.5, 0.36), fleck * 0.5 * smoothstep(266.0, 280.0, r) * (1.0 - smoothstep(420.0, 520.0, r)));
            // Rock and snow by height; ridges go blue with distance.
            vec3 rock = mix(vec3(0.2, 0.25, 0.27), vec3(0.34, 0.38, 0.4), smoothstep(0.42, 0.6, mid));
            // Forested slopes up to bare rock on the high ridges, snow only on the peaks.
            c = mix(c, mix(vec3(0.06, 0.15, 0.06), vec3(0.13, 0.24, 0.08), dab), smoothstep(40.0, 90.0, vPaint.y) * 0.85);
            c = mix(c, rock, smoothstep(190.0, 280.0, vPaint.y + mid * 60.0));
            c = mix(c, vec3(0.86, 0.9, 0.95), smoothstep(350.0, 372.0, vPaint.y + (mid - 0.5) * 130.0));
            // Packed earth: the road to the gate and the ring under each wall.
            float road = abs(at.y - sin(at.x * 0.045) * 1.6) - 2.3 + (dab - 0.5) * 1.6;
            float dirt = (1.0 - smoothstep(-0.25, 0.25, road)) * step(262.0, at.x) * (1.0 - smoothstep(560.0, 640.0, at.x + dab * 60.0));
            dirt = max(dirt, 1.0 - smoothstep(-0.4, 0.4, r - 268.0 + (dab - 0.5) * 3.0));
            c = mix(c, vec3(0.43, 0.31, 0.19) * (0.82 + 0.36 * dab), dirt);
            // Cobbled streets inside the walls, worn paler down the middle.
            if (r < 262.0) {
              vec3 k = texture2D(uCobbles, at / 7.0).rgb;
              c = k * mix(vec3(0.6, 0.52, 0.44), vec3(0.86, 0.75, 0.6), smoothstep(0.4, 0.62, mid)) * 0.95;
              c = mix(c, vec3(0.17, 0.24, 0.08), smoothstep(0.62, 0.7, dab * 0.6 + big * 0.4) * 0.6);
            }
            // Rain: rings spreading in the wet ground near the camera.
            if (uWet > 0.01) {
              vec2 cellP = at / 1.6;
              vec2 id = floor(cellP);
              float h1 = fract(sin(dot(id, vec2(27.1, 61.7))) * 43758.5);
              float ph = fract(uTime * 0.9 + h1);
              float d = length(fract(cellP) - 0.5 - (vec2(h1, fract(h1 * 7.3)) - 0.5) * 0.5);
              float ring = (1.0 - smoothstep(0.0, 0.035, abs(d - ph * 0.4))) * (1.0 - ph);
              float near = 1.0 - smoothstep(25.0, 70.0, distance(cameraPosition, vPaint));
              c = mix(c, c * 1.4 + 0.05, ring * near * uWet * 0.6);
            }
            diffuseColor.rgb = c;`,
        },
      }),
    []
  );
  return <mesh geometry={geometry} material={material} receiveShadow />;
}

// ── Walls ──────────────────────────────────────────────────────────────────

export function Walls({ rings }) {
  const town = useTown();
  const outer = rings[0];
  return (
    <>
      {rings.map((ring) => (
        <Wall key={ring.index} {...ring} />
      ))}
      <WallWalk rings={rings} />
      <WallTowers rings={rings} />
      {/* The town gate, at the end of the road from the start field. */}
      <group position={[outer.wallRadius + outer.wallThickness / 2 + 1, 0, 0]} rotation-y={Math.PI / 2}>
        <Model model={town.gate} />
      </group>
    </>
  );
}

const lathe = (points, segments = 256) =>
  new THREE.LatheGeometry(
    points.map(([x, y]) => new THREE.Vector2(x, y)),
    segments
  );

// A roofed timber walk along the town side of every wall, as on old German
// town walls: tiled lean-to, dark opening, plank rail. Three draw calls in all.
const POST_EVERY = 3.4;
function WallWalk({ rings }) {
  const { roof, wood, posts } = useMemo(() => {
    const band = (R, points, u) => {
      const g = lathe(points);
      const uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * Math.round((2 * Math.PI * R) / u));
      return g;
    };
    const faces = rings.map(({ wallRadius, wallHeight: H, wallThickness }) => ({ R: wallRadius, H, r: wallRadius - wallThickness / 2 }));
    return {
      roof: mergeGeometries(faces.map(({ R, H, r }) => band(R, [[r + 0.5, H + 0.7], [r - 1.6, H - 0.5], [r - 3.3, H - 1.9]], 4))),
      wood: mergeGeometries(
        faces.flatMap(({ R, H, r }) => [
          band(R, [[r - 3.3, H - 1.9], [r - 3.3, H - 2.2], [r - 2.5, H - 2.1]], 4),
          band(R, [[r - 2.5, H - 4.4], [r - 2.65, H - 4.5], [r - 2.65, H - 6.1], [r - 2.3, H - 6.4], [r - 0.2, H - 8.2]], 4),
        ])
      ),
      posts: faces.flatMap(({ R, H, r }) => {
        const n = Math.round((2 * Math.PI * R) / POST_EVERY);
        return Array.from({ length: n }, (_, k) => ({ a: (k / n) * Math.PI * 2, r: r - 2.5, y: H - 6.2 }));
      }),
    };
  }, [rings]);
  const post = useMemo(() => new THREE.BoxGeometry(0.28, 4.3, 0.28).translate(0, 2.15, 0), []);
  return (
    <>
      <mesh geometry={roof} material={once("walk-roof", () => toon({ color: "#96604c", map: repeated(tiles(), 1, 1), normalMap: repeated(tilesNormal(), 1, 1), normalScale: TILE_RELIEF, mottle: 0.5, side: THREE.DoubleSide }))} castShadow receiveShadow />
      <mesh geometry={wood} material={plain("#77604c", { side: THREE.DoubleSide })} receiveShadow />
      <Stamp
        geometry={post}
        material={plain("#5f4b3c")}
        count={posts.length}
        cast={false}
        place={(i, m) => m.makeRotationY(posts[i].a).setPosition(...polar(posts[i].r, posts[i].a, posts[i].y))}
      />
    </>
  );
}

// Watch towers on the outer face of every wall.
const TOWER_ROOF = ["#96604c", "#7f5145", "#a06d50", "#86604f"];
function WallTowers({ rings }) {
  const town = useTown();
  const spots = useMemo(() => wallTowers(rings), [rings]);
  return (
    <Instances
      model={town["wall-tower"]}
      count={spots.length}
      place={(i, m) => m.makeRotationY(spots[i].yaw).setPosition(...spots[i].at)}
      tints={{ roof: (i) => TOWER_ROOF[(i * 3) % TOWER_ROOF.length] }}
    />
  );
}

// Tall pale panels between ribs, thicker at the foot, with a lip on top.
const RIB_EVERY = 13;
function Wall({ wallRadius: R, wallHeight: H, wallThickness: t }) {
  const { geo, faceMat, topMat, trimMat, ribMat, ribs } = useMemo(() => {
    const o1 = R + t / 2;
    const o0 = o1 + 1.4;
    const i1 = R - t / 2;
    const i0 = i1 - 1.4;
    const around = Math.round((2 * Math.PI * R) / 18);
    const n = Math.floor((2 * Math.PI * R) / RIB_EVERY);
    return {
      geo: {
        outer: lathe([[o0, 0], [o1, H]]),
        inner: lathe([[i1, H], [i0, 0]]),
        top: lathe([[o1, H], [i1, H]]),
        // Parapet, cornice and plinth, as one mesh.
        trim: mergeGeometries([
          lathe([[o1 - 0.8, H], [o1 + 0.5, H], [o1 + 0.5, H + 1.2], [o1 - 0.8, H + 1.2], [o1 - 0.8, H]]),
          lathe([[o1 + 0.1, H - 3.6], [o1 + 1.5, H - 2.6], [o1 + 1.5, H - 1.2], [o1 + 0.5, H - 0.9], [o1 + 0.5, H]]),
          lathe([[o0 + 1.0, 0], [o0 + 0.8, 2.4], [o0 - 0.2, 3.0]]),
        ]),
      },
      faceMat: wallMat("#bdbab2"),
      topMat: stoneMat(around, 0.35, "#bfb8ad"),
      trimMat: wallMat("#c9c6be"),
      ribMat: wallMat("#c4c1b9"),
      // Outside and inside faces both have them.
      ribs: { n, out: o0 - 0.1, in: i0 + 0.1 },
    };
  }, [R, H, t]);
  return (
    <group>
      <mesh geometry={geo.outer} material={faceMat} castShadow receiveShadow />
      <mesh geometry={geo.inner} material={faceMat} castShadow receiveShadow />
      <mesh geometry={geo.top} material={topMat} receiveShadow />
      <mesh geometry={geo.trim} material={trimMat} castShadow receiveShadow />
      <Stamp
        geometry={ribGeometry()}
        material={ribMat}
        count={ribs.n * 2}
        cast
        place={(i, m) => {
          const a = ((i % ribs.n) + 0.5) * ((Math.PI * 2) / ribs.n);
          const inside = i >= ribs.n;
          const r = inside ? ribs.in : ribs.out;
          m.compose(
            new THREE.Vector3(Math.cos(a) * r, 0, -Math.sin(a) * r),
            yawQ(a + (inside ? Math.PI : 0)),
            new THREE.Vector3(1, H - 2.6, 1)
          );
        }}
      />
    </group>
  );
}

// One buttress, facing +x: battered like the wall, with chamfered edges.
function ribGeometry() {
  return once("rib", () => {
    const g = new THREE.BoxGeometry(2, 1, 1.9, 1, 1, 1).translate(0, 0.5, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) > 0.5) p.setX(i, p.getX(i) - 1.25);
      if (p.getX(i) > -0.3) p.setZ(i, p.getZ(i) * 0.72);
    }
    g.computeVertexNormals();
    return g;
  });
}

// ── Houses ─────────────────────────────────────────────────────────────────

// A unit gabled roof: ridge along x at y = 1, eaves at z = ±0.5.
function roofGeometry() {
  return once("roof-geo", () => {
    const g = new THREE.BufferGeometry();
    const p = [
      [-0.5, 0, 0.5], [0.5, 0, 0.5], [0.5, 1, 0], [-0.5, 0, 0.5], [0.5, 1, 0], [-0.5, 1, 0],
      [0.5, 0, -0.5], [-0.5, 0, -0.5], [-0.5, 1, 0], [0.5, 0, -0.5], [-0.5, 1, 0], [0.5, 1, 0],
    ].flat();
    const uv = [0, 0, 1, 0, 1, 0.6, 0, 0, 1, 0.6, 0, 0.6, 0, 0, 1, 0, 1, 0.6, 0, 0, 1, 0.6, 0, 0.6];
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return g;
  });
}

const PLASTER = ["#f7ecd8", "#eed9b6", "#dcc7a8", "#f3e3c2", "#cdbda2", "#e6c39c", "#cfcab8"];
const ROOF = ["#a56e58", "#8d6153", "#b08066", "#7a564b", "#9b7359", "#80665a", "#b08e6c", "#71605a"];

// Low plots get the low models, tall plots the tall ones, so timbers and
// windows keep their proportions.
const TALL = 13;
const VARIANTS = [
  { name: "house-a", eaves: 10.5, tall: false, odd: 0 },
  { name: "house-b", eaves: 10.5, tall: false, odd: 1 },
  { name: "house-c", eaves: 16, tall: true, odd: 0 },
  { name: "house-d", eaves: 16, tall: true, odd: 1 },
];

export function Houses({ houses: all }) {
  const town = useTown();
  const houses = useMemo(() => all.filter((h) => h.kind !== "tower"), [all]);
  const towers = useMemo(() => all.filter((h) => h.kind === "tower"), [all]);
  const box = useMemo(() => new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), []);
  const placed = (list, scale, y = () => 0) => (i, m) => {
    const h = list[i];
    m.compose(new THREE.Vector3(h.position[0], y(h), h.position[2]), yawQ(h.yaw), new THREE.Vector3(...scale(h)));
  };
  const bells = useMemo(() => ({ body: toon({ vertexColors: true, motion: "bell", side: THREE.DoubleSide }) }), []);
  return (
    <group>
      {VARIANTS.map(({ name, eaves, tall, odd }) => {
        const list = houses.filter((h, i) => h.size[1] >= TALL === tall && i % 2 === odd);
        return (
          <Culled
            key={name}
            near={town[name]}
            far={town[`${name}-far`]}
            count={list.length}
            place={placed(list, (h) => [h.size[0] / 9, h.size[1] / eaves, h.size[2] / 9])}
            tints={{ body: (i) => PLASTER[(i * 5) % PLASTER.length], roof: (i) => ROOF[(i * 7) % ROOF.length] }}
          />
        );
      })}
      {/* Plain boxes and prisms cast the houses' shadows, at 1% of the triangles. */}
      <Stamp geometry={box} material={ghost()} count={houses.length} place={placed(houses, (h) => [h.size[0] * 0.92, h.size[1], h.size[2] * 0.92])} cast receive={false} />
      <Stamp
        geometry={roofGeometry()}
        material={ghost()}
        count={houses.length}
        place={placed(houses, (h) => [h.size[0] * 1.14, h.size[1] * 0.42, h.size[2] * 1.16], (h) => h.size[1] - 1)}
        cast
        receive={false}
      />
      <Instances
        model={town.tower}
        count={towers.length}
        place={placed(towers, (h) => [1, h.size[1] / 27, 1])}
        tints={{ roof: () => "#f4f1ea" }}
      />
      <Instances model={town.bell} materials={bells} count={towers.length} place={placed(towers, () => [1.15, 1.15, 1.15], (h) => (h.size[1] / 27) * 31.1)} />
    </group>
  );
}

// ── Farms beyond the walls ─────────────────────────────────────────────────

const FARM_ROOF = ["#9a4a32", "#a85a3a", "#7f3b2b", "#b0653f", "#8d5a44"];
const FENCE = 4; // metres per fence section
export function Farms({ farms }) {
  const town = useTown();
  const buildings = useMemo(() => farms.flatMap((f) => f.buildings), [farms]);
  // Each yard is a fenced square with a gap on one side for the gate.
  const fence = useMemo(
    () =>
      farms.flatMap(({ position: [x, , z], yaw, yard }) =>
        [0, 1, 2, 3].flatMap((side) => {
          const n = Math.ceil((yard * 2) / FENCE);
          return Array.from({ length: n }, (_, k) => {
            if (side === 0 && k === Math.floor(n / 2)) return null;
            const [along, a] = [-yard + (k + 0.5) * ((yard * 2) / n), yaw + (side * Math.PI) / 2];
            const [c, s] = [Math.cos(a), Math.sin(a)];
            return { x: x + along * c + yard * s, z: z - along * s + yard * c, yaw: a, length: (yard * 2) / n };
          }).filter(Boolean);
        })
      ),
    [farms]
  );
  return (
    <>
      {["house-a", "house-b"].map((name, odd) => {
        const list = buildings.filter((_, i) => i % 2 === odd);
        return (
          <Culled
            key={name}
            near={town[name]}
            far={town[`${name}-far`]}
            count={list.length}
            place={(i, m) => {
              const { position: [x, , z], yaw, scale } = list[i];
              m.compose(new THREE.Vector3(x, terrainHeight(x, z) - 0.6, z), yawQ(yaw), new THREE.Vector3(scale, scale * 0.8, scale));
            }}
            tints={{ body: (i) => PLASTER[(i * 3 + odd) % PLASTER.length], roof: (i) => FARM_ROOF[(i * 2 + odd) % FARM_ROOF.length] }}
          />
        );
      })}
      <Stamp
        geometry={fenceGeometry()}
        material={plain("#6e5540")}
        count={fence.length}
        cast={false}
        place={(i, m) => {
          const f = fence[i];
          m.compose(new THREE.Vector3(f.x, terrainHeight(f.x, f.z), f.z), yawQ(f.yaw), new THREE.Vector3(f.length / FENCE, 1, 1));
        }}
      />
    </>
  );
}

// One fence section along x: a post at each end and two rails.
function fenceGeometry() {
  return once("fence", () =>
    mergeGeometries([
      new THREE.BoxGeometry(0.22, 1.5, 0.22).translate(-FENCE / 2 + 0.11, 0.75, 0),
      new THREE.BoxGeometry(0.22, 1.5, 0.22).translate(FENCE / 2 - 0.11, 0.75, 0),
      new THREE.BoxGeometry(FENCE, 0.12, 0.08).translate(0, 1.15, 0),
      new THREE.BoxGeometry(FENCE, 0.12, 0.08).translate(0, 0.6, 0),
    ])
  );
}

// ── Trees ──────────────────────────────────────────────────────────────────

const LEAVES = ["#5f8a3a", "#4a7232", "#7c9c45", "#3d6030", "#6c8d3c"];

export function Trees({ trees, woods }) {
  const town = useTown();
  // Town and field trees cast shadows; the woods beyond are out of range.
  return [
    { list: trees, cast: true },
    { list: woods, cast: false },
  ].flatMap(({ list, cast }) =>
    ["tree", "poplar"].map((name, kind) => {
      const some = list.filter((_, i) => (i % 3 === 0) === (kind === 1));
      return (
        <Instances
          key={`${name}-${cast}`}
          model={town[name]}
          count={some.length}
          cast={cast}
          place={(i, m) => {
            const { position: [x, , z], scale: s } = some[i];
            m.compose(new THREE.Vector3(x, terrainHeight(x, z), z), yawQ(i * 2.4), new THREE.Vector3(s, s * (0.9 + (i % 4) * 0.08), s));
          }}
          tints={{ leaf: (i) => LEAVES[(i * 3) % LEAVES.length] }}
        />
      );
    })
  );
}

// ── Landmarks ──────────────────────────────────────────────────────────────

function Banners({ s, h, color }) {
  const hb = h * 0.38;
  const geometry = useMemo(() => {
    // A swallowtail: the middle of the hem is cut up.
    const g = new THREE.PlaneGeometry(2.6, hb, 6, 12).translate(0, -hb / 2, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) < -hb * 0.99) p.setY(i, -hb + (1.3 - Math.abs(p.getX(i))) * 0.9);
    return g;
  }, [hb]);
  const material = once(`banner-${color}`, () => toon({ color, motion: "banner", side: THREE.DoubleSide, mottle: 0.25 }));
  return [0, Math.PI / 2, Math.PI, -Math.PI / 2].map((a) => (
    <mesh
      key={a}
      geometry={geometry}
      position={[Math.sin(a) * (s / 2 + 0.1), h * 0.9, Math.cos(a) * (s / 2 + 0.1)]}
      rotation-y={a}
      material={material}
      castShadow
    />
  ));
}

function Flag({ y, color }) {
  const geometry = useMemo(() => new THREE.PlaneGeometry(2.6, 1.5, 12, 4).translate(1.3, 0, 0), []);
  return (
    <group position-y={y}>
      <mesh position-y={3} material={plain("#4a3526")} castShadow>
        <cylinderGeometry args={[0.1, 0.14, 6, 8]} />
      </mesh>
      <mesh geometry={geometry} position={[0.1, 5.1, 0]} material={once(`flag-${color}`, () => toon({ color, motion: "flag", side: THREE.DoubleSide }))} castShadow />
    </group>
  );
}

const ROOF_OF = { watchtower: "#a3aba6", library: "#8f9c90", "guild-hall": "#a8644c" };

export function Landmark({ landmark, index }) {
  const town = useTown();
  const { position, pad, model } = landmark;
  const h = pad.top;
  const s = pad.halfSize * 2;
  const theme = THEMES[landmark.slug];
  const banner = theme?.color ?? PALETTE.banners[index % PALETTE.banners.length];
  const roof = once(`roof-${model}`, () => toon({ vertexColors: true, color: ROOF_OF[model], map: tiles(), normalMap: tilesNormal(), normalScale: TILE_RELIEF, mottle: 0.5, side: THREE.DoubleSide }));
  return (
    <group position={[position[0], 0, position[2]]}>
      <Model model={town[model]} materials={{ roof }} />
      <Banners s={model === "watchtower" ? s + 1.6 : s + 2.2} h={h * (model === "watchtower" ? 1 : 0.72)} color={banner} />
      <group position={[pad.halfSize - FLAG_INSET, 0, pad.halfSize - FLAG_INSET]}>
        <Flag y={h} color={banner} />
      </group>
      {theme && <SetPiece landmark={landmark} panels={theme.panels} />}
    </group>
  );
}

// The piece on the terrace that says what this place is about. It faces the
// landing spot, across the view you land with, and is only drawn from nearby.
const SET_PIECE_FROM = 200;
function SetPiece({ landmark: { slug, position, pad, view }, panels }) {
  const town = useTown();
  const group = useRef();
  const boards = useMemo(
    () =>
      panels.map((panel) => {
        const [w, h] = panel.size;
        const geometry = new THREE.PlaneGeometry(w, h, 8, 6);
        // Pennants hang from their top edge and end in a point.
        if (panel.hangs) {
          const p = geometry.attributes.position;
          for (let i = 0; i < p.count; i++) {
            const down = 0.5 - p.getY(i) / h;
            p.setY(i, p.getY(i) + Math.abs(p.getX(i) / w) * h * 0.5 * down);
          }
        }
        return { at: panel.at, geometry, // ink keeps the brush filter off the lettering.
          material: toon({ map: lettering(panel), side: THREE.DoubleSide, ink: true }) };
      }),
    [panels]
  );
  useFrame(({ camera }) => {
    group.current.visible = Math.hypot(camera.position.x - position[0], camera.position.z - position[2]) < SET_PIECE_FROM;
  });
  return (
    <group ref={group} position-y={pad.top} rotation-y={view}>
      <Model model={town[`kit-${slug}`]} />
      {boards.map(({ at, geometry, material }, i) => (
        <mesh key={i} geometry={geometry} material={material} position={at} receiveShadow />
      ))}
    </group>
  );
}

// The keep at the centre of the town, tall enough to see over every wall.
export function Keep() {
  const town = useTown();
  const roof = once("roof-keep", () => toon({ vertexColors: true, map: tiles(), normalMap: tilesNormal(), normalScale: TILE_RELIEF, mottle: 0.4, side: THREE.DoubleSide }));
  return (
    <group position={KEEP.position}>
      <Model model={town.keep} materials={{ roof }} />
      <group position={[0, 66.5, 0]}>
        <Flag y={0} color={PALETTE.banners[0]} />
      </group>
    </group>
  );
}

export function Board({ board }) {
  const town = useTown();
  const roof = once("roof-board", () => toon({ vertexColors: true, color: "#b57a64", map: tiles(), normalMap: tilesNormal(), normalScale: TILE_RELIEF, side: THREE.DoubleSide }));
  return (
    <group position={[board.position[0], 0, board.position[2]]}>
      <Model model={town.board} materials={{ roof }} />
    </group>
  );
}

// Colossal stone guardians standing over the outer town, weathered like the
// walls.
export function Titans({ titans }) {
  const town = useTown();
  const material = useMemo(() => ({ body: toon({ vertexColors: true, look: "statue", side: THREE.DoubleSide }) }), []);
  return titans.map((t, i) => (
    <group key={i} position={[t.position[0], 0, t.position[2]]} rotation-y={Math.atan2(t.position[0], t.position[2])}>
      <Model model={town.guardian} materials={material} />
    </group>
  ));
}
