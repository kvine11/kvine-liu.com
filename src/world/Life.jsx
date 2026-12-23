// The small things that keep the town and the field moving: chimney smoke,
// windmills, wind through grass and flowers, petals on the air. Decoration
// only: nothing here is in the layout data, so nothing affects travel.
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { START_CLEAR, mulberry32, polar } from "./layout";
import { clock, mood, toon, useShader } from "./paint";
import { useTown } from "./models";
import { puff } from "./textures";
import { Instances, terrainHeight } from "./Scene";

export default function Life({ world, light = false }) {
  return (
    <>
      <Smoke houses={world.houses} />
      <Windmills />
      <Meadow count={light ? 3500 : 11000} />
      <Petals />
    </>
  );
}

// ── Chimney smoke ──────────────────────────────────────────────────────────

const PUFFS = 14;
function Smoke({ houses }) {
  const geometry = useMemo(() => {
    const from = houses.filter((h, i) => h.kind !== "tower" && i % 5 === 0);
    const base = [];
    const age = [];
    for (const h of from) {
      // The chimney's place on the 9 × 9 m model, scaled to this plot.
      const [w, eaves, d] = h.size;
      const c = Math.cos(h.yaw);
      const s = Math.sin(h.yaw);
      const [x, z] = [(2.7 * w) / 9, (0.95 * d) / 9];
      for (let k = 0; k < PUFFS; k++) {
        base.push(h.position[0] + x * c + z * s, eaves + 8.6, h.position[2] - x * s + z * c);
        age.push(k / PUFFS + ((h.position[0] * 0.13) % 1), (h.position[2] * 0.7 + k * 1.7) % 6.28);
      }
    }
    const g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1));
    g.instanceCount = base.length / 3;
    g.setAttribute("base", new THREE.InstancedBufferAttribute(new Float32Array(base), 3));
    g.setAttribute("age", new THREE.InstancedBufferAttribute(new Float32Array(age), 2));
    return g;
  }, [houses]);
  const material = useShader({
      transparent: true,
      depthWrite: false,
      uniforms: { uTime: clock, uMood: mood, map: { value: puff() } },
      vertexShader: `
        #include <common>
        #include <logdepthbuf_pars_vertex>
        uniform float uTime; attribute vec3 base; attribute vec2 age; varying vec2 vUv; varying float vA;
        void main(){
          float t = fract(age.x + uTime * 0.075);
          vec3 at = base + vec3(t * t * 9.0 + sin(t * 9.0 + age.y) * 0.5 * t, t * 11.0, t * t * 4.0 + cos(t * 7.0 + age.y) * 0.5 * t);
          float size = 1.0 + t * 5.0;
          float a = age.y + t * 1.5;
          vec2 q = mat2(cos(a), sin(a), -sin(a), cos(a)) * position.xy * size;
          vUv = uv;
          vA = smoothstep(0.0, 0.08, t) * (1.0 - smoothstep(0.25, 1.0, t)) * 0.55;
          vec4 mv = viewMatrix * vec4(at, 1.0);
          mv.xy += q;
          gl_Position = projectionMatrix * mv;
          #include <logdepthbuf_vertex>
        }`,
      fragmentShader: `
        #include <common>
        #include <logdepthbuf_pars_fragment>
        uniform float uMood; uniform sampler2D map; varying vec2 vUv; varying float vA;
        void main(){
          #include <logdepthbuf_fragment>
          float a = smoothstep(0.12, 0.6, texture2D(map, vUv).a) * vA; // a painted puff, not a blur
          if (a < 0.01) discard;
          vec3 c = mix(vec3(0.8, 0.85, 0.92), vec3(1.0, 0.99, 0.96), smoothstep(0.3, 0.65, vUv.y));
          gl_FragColor = vec4(mix(c, c * vec3(1.0, 0.82, 0.7), uMood), a);
        }`,
  });
  return <mesh geometry={geometry} frustumCulled={false} material={material} />;
}

// ── Windmills on the low hills outside the outer wall ──────────────────────

const MILLS = [[372, -0.34, 1.15], [440, -0.52, 1.3], [395, 0.36, 1.1], [500, 0.24, 1.4], [430, 0.95, 1.25], [460, -1.25, 1.3], [450, 2.3, 1.3], [470, 3.6, 1.3], [560, 1.6, 1.4], [610, 2.9, 1.5], [580, 4.4, 1.4], [540, 5.3, 1.3]].map(([r, angle, scale]) => {
  const [x, , z] = polar(r, angle);
  // Sails face the start field, more or less.
  return { x, z, y: terrainHeight(x, z) - 0.3, scale, yaw: Math.atan2(400 - x, -z) + Math.sin(r) * 0.5 };
});
function Windmills() {
  const town = useTown();
  const mat = useMemo(() => ({ sails: toon({ vertexColors: true, motion: "spin", side: THREE.DoubleSide }) }), []);
  const at = (i, m, up = 0, out = 0) => {
    const w = MILLS[i];
    m.compose(
      new THREE.Vector3(w.x + Math.sin(w.yaw) * out * w.scale, w.y + up * w.scale, w.z + Math.cos(w.yaw) * out * w.scale),
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), w.yaw),
      new THREE.Vector3(w.scale, w.scale, w.scale)
    );
  };
  return (
    <>
      <Instances model={town.windmill} count={MILLS.length} place={(i, m) => at(i, m)} />
      <Instances model={town.sails} count={MILLS.length} place={(i, m) => at(i, m, 12.85, 3.9)} materials={{ body: mat.sails }} />
    </>
  );
}

// ── Grass and wildflowers round the start ──────────────────────────────────

const FLOWERS = ["#efe4cc", "#e6d3a4", "#d8b978", "#f3ecdc", "#b9a4ae", "#e3c67e"];

// One tuft: nine curved blades. Normals point up, so tufts take the
// ground's light and melt into it.
function tuftGeometry() {
  const rand = mulberry32(5);
  const p = [];
  const c = [];
  for (let b = 0; b < 9; b++) {
    const a = rand() * 6.28;
    const h = 0.32 + rand() * 0.42;
    const [x, z] = [(rand() - 0.5) * 0.7, (rand() - 0.5) * 0.7];
    const [dx, dz] = [Math.cos(a) * 0.026, Math.sin(a) * 0.026];
    const [lx, lz] = [Math.sin(a) * h * 0.35, Math.cos(a) * h * 0.35];
    const l = [x - dx, 0, z - dz], r = [x + dx, 0, z + dz];
    const ml = [x - dx * 0.8 + lx * 0.3, h * 0.55, z - dz * 0.8 + lz * 0.3], mr = [x + dx * 0.8 + lx * 0.3, h * 0.55, z + dz * 0.8 + lz * 0.3];
    const t = [x + lx, h, z + lz];
    p.push(...l, ...r, ...mr, ...l, ...mr, ...ml, ...ml, ...mr, ...t);
    for (const y of [0, 0, 0.55, 0, 0.55, 0.55, 0.55, 0.55, 1]) c.push(0.62 + 0.5 * y, 0.62 + 0.5 * y, 0.62 + 0.3 * y);
  }
  return finish(p, c);
}

// One flower: a stem and five petals round a pale eye.
function flowerGeometry() {
  const p = [-0.012, 0, 0, 0.012, 0, 0, 0, 0.56, 0];
  const c = [0.2, 0.4, 0.12, 0.2, 0.4, 0.12, 0.25, 0.45, 0.15];
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * 6.28;
    const at = (da, r, y) => [Math.cos(a + da) * r, y, Math.sin(a + da) * r];
    p.push(0, 0.56, 0, ...at(-0.55, 0.11, 0.62), ...at(0, 0.19, 0.6), 0, 0.56, 0, ...at(0, 0.19, 0.6), ...at(0.55, 0.11, 0.62));
    for (let i = 0; i < 2; i++) c.push(0.75, 0.75, 0.75, 1, 1, 1, 1.1, 1.1, 1.1);
  }
  return finish(p, c);
}
function finish(p, c) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  return g;
}

function Meadow({ count }) {
  const grass = useRef();
  const flowers = useRef();
  const blooms = Math.round(count / 3);
  const { tuft, flower, material } = useMemo(
    () => ({
      tuft: tuftGeometry(),
      flower: flowerGeometry(),
      // No depth writes, so the ink pass doesn't outline every blade.
      material: toon({ vertexColors: true, side: THREE.DoubleSide, motion: "grass", transparent: true, depthWrite: false }),
    }),
    []
  );
  useLayoutEffect(() => {
    const rand = mulberry32(77);
    const m = new THREE.Matrix4();
    const c = new THREE.Color();
    const [cx, , cz] = START_CLEAR.at;
    const spot = (near) => {
      for (;;) {
        const r = near * Math.pow(rand(), 0.75);
        const a = rand() * 6.28;
        const [x, z] = [cx + Math.cos(a) * r, cz + Math.sin(a) * r];
        if (Math.hypot(x, z) < 267 || onRoad(x, z) || Math.hypot(x - cx, z - 10) < 4.6) continue;
        if (Math.hypot(x - cx - 7, z) < 7) continue; // clear of the opening camera, 7 m behind the scout
        return [x, z];
      }
    };
    const put = (mesh, n, near, size, tint) => {
      for (let i = 0; i < n; i++) {
        const [x, z] = spot(near);
        const s = size * (0.7 + rand() * 0.7);
        m.makeRotationY(rand() * 6.28).scale(new THREE.Vector3(s, s, s)).setPosition(x, terrainHeight(x, z), z);
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, tint(x, z, c));
      }
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
    };
    put(grass.current, count, 78, 1, (x, z, k) => k.set("#5d8a34").lerp(new THREE.Color("#a9c25c"), rand() * 0.8));
    // Flowers grow in drifts of one colour.
    put(flowers.current, blooms, 60, 0.72, (x, z, k) => k.set(FLOWERS[Math.abs(Math.floor(Math.sin(x * 0.11) * 3 + Math.cos(z * 0.13) * 3 + rand() * 1.6)) % FLOWERS.length]));
  }, [count]);
  return (
    <>
      <instancedMesh ref={grass} args={[tuft, material, count]} frustumCulled={false} />
      <instancedMesh ref={flowers} args={[flower, material, blooms]} frustumCulled={false} renderOrder={1} />
    </>
  );
}

// The dirt road from the start field to the gate (the land paints the same).
export const roadCentre = (x) => Math.sin(x * 0.045) * 1.6;
const onRoad = (x, z) => x > 260 && Math.abs(z - roadCentre(x)) < 2.6;

// ── Petals on the wind, in a box that follows the camera ───────────────────

function Petals({ count = 130 }) {
  const geometry = useMemo(() => {
    const rand = mulberry32(91);
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, 0, 0, 0.55, 0, 1, 0, 0, -1, 0, 0, 1, 0, 0, 0, -0.55, 0], 3));
    g.instanceCount = count;
    g.setAttribute("seed", new THREE.InstancedBufferAttribute(Float32Array.from({ length: count * 4 }, rand), 4));
    return g;
  }, [count]);
  const material = useShader({
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      uniforms: { uTime: clock, uMood: mood },
      vertexShader: `
        #include <common>
        #include <logdepthbuf_pars_vertex>
        uniform float uTime; attribute vec4 seed; varying float vKind, vA;
        void main(){
          const float BOX = 44.0;
          vec3 p = seed.xyz * BOX + uTime * vec3(2.2 + seed.w, -0.45 - seed.w * 0.4, 1.1);
          p += vec3(sin(uTime * 0.9 + seed.w * 20.0), sin(uTime * 1.3 + seed.x * 20.0) * 0.8, cos(uTime * 0.7 + seed.y * 20.0));
          p = mod(p - cameraPosition, BOX) - BOX * 0.5;
          float a = uTime * (1.2 + seed.w * 2.0) + seed.x * 6.28;
          float b = uTime * (0.8 + seed.y * 1.6) + seed.z * 6.28;
          vec3 q = position * (0.05 + seed.w * 0.05);
          q.xy = mat2(cos(a), sin(a), -sin(a), cos(a)) * q.xy;
          q.yz = mat2(cos(b), sin(b), -sin(b), cos(b)) * q.yz;
          vKind = seed.w;
          vA = smoothstep(22.0, 15.0, length(p)) * smoothstep(1.2, 3.0, length(p));
          gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + p + q, 1.0);
          #include <logdepthbuf_vertex>
        }`,
      fragmentShader: `
        #include <common>
        #include <logdepthbuf_pars_fragment>
        uniform float uMood; varying float vKind, vA;
        void main(){
          #include <logdepthbuf_fragment>
          vec3 c = vKind < 0.5 ? vec3(1.0, 0.93, 0.9) : vKind < 0.8 ? vec3(0.93, 0.66, 0.68) : vec3(0.62, 0.72, 0.3);
          gl_FragColor = vec4(mix(c, c * vec3(1.0, 0.85, 0.7), uMood), vA * 0.95);
        }`,
  });
  return <mesh geometry={geometry} frustumCulled={false} material={material} />;
}
