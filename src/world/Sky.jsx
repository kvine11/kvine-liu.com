// Everything overhead, held at a hazy late afternoon: a cream-to-slate dome,
// heavy cumulus that billow as they cross, birds, and one low warm light.
import { useMemo, useRef } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import * as THREE from "three";
import cloudsUrl from "./models/clouds.webp?url";
import { mulberry32 } from "./layout";
import { clock, mood, useShader } from "./paint";
import { tileNoise } from "./textures";
import { wet } from "./weather";

const sunAt = (elevationDeg, scale = 1) => {
  const e = (elevationDeg * Math.PI) / 180;
  const flat = Math.hypot(0.36, 0.93);
  return [(0.36 / flat) * Math.cos(e) * scale, Math.sin(e) * scale, (-0.93 / flat) * Math.cos(e) * scale];
};
// The painted sun sits lower than the light that casts shadows, so the 40 m
// walls don't put every ring in shade.
const SUN_SKY = sunAt(19);
const LIGHT = sunAt(35, 400);

const HAZE = "#dcc9a6";

// What rain does to the light: the sun dims, the sky light and the haze go grey.
const DRY = { sun: 3.1, sky: new THREE.Color("#bfc2cb"), haze: new THREE.Color(HAZE) };
const RAINY = { sun: 1.9, sky: new THREE.Color("#a9b2bf"), haze: new THREE.Color("#b9b7ae") };

export function SkyAndLight() {
  const sun = useRef(null);
  const sky = useRef(null);
  const fog = useRef(null);
  useFrame(() => {
    const w = wet.value;
    if (sun.current) sun.current.intensity = DRY.sun + (RAINY.sun - DRY.sun) * w;
    sky.current?.color.lerpColors(DRY.sky, RAINY.sky, w);
    fog.current?.color.lerpColors(DRY.haze, RAINY.haze, w);
  });
  return (
    <>
      <Dome />
      <Clouds />
      <Clouds low />
      <Birds />
      <fogExp2 ref={fog} attach="fog" args={[HAZE, 0.00155]} />
      <hemisphereLight ref={sky} args={["#bfc2cb", "#97836a", 1.95]} />
      <directionalLight
        ref={sun}
        color="#ffdca8"
        position={LIGHT}
        intensity={3.1}
        castShadow
        shadow-mapSize={[4096, 4096]}
        shadow-bias={-0.0003}
        shadow-normalBias={0.5}
        shadow-camera-left={-420} // reaches the start field
        shadow-camera-right={300}
        shadow-camera-top={300}
        shadow-camera-bottom={-300}
        shadow-camera-far={900}
      />
    </>
  );
}

const color = (hex) => ({ value: new THREE.Color(hex) });

function Dome() {
  const material = useShader({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: clock,
      uWet: wet,
      uNoise: { value: tileNoise() },
      zenith: color("#5f8291"),
      mid: color("#a9b8ae"),
      low: color("#ecd6a8"),
      below: color(HAZE),
      sunDir: { value: new THREE.Vector3(...SUN_SKY).normalize() },
    },
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform float uTime, uWet; uniform sampler2D uNoise;
      uniform vec3 zenith, mid, low, below, sunDir; varying vec3 vDir;
      void main(){
        vec3 dir = normalize(vDir);
        float s = max(dot(dir, sunDir), 0.0);
        // Washes laid unevenly, so the bands never read as a gradient fill.
        float wash = texture2D(uNoise, dir.xz / (max(dir.y, 0.0) + 0.6) * 0.22 + uTime * 0.0006).r - 0.5;
        float h = dir.y + wash * 0.12 * smoothstep(0.0, 0.2, dir.y);
        vec3 c = mix(low, mid, smoothstep(0.02, 0.3, h));
        c = mix(c, zenith, smoothstep(0.22, 0.85, h));
        // A thin, broken veil of high cloud.
        c = mix(c, vec3(0.93, 0.87, 0.74), smoothstep(0.06, 0.3, wash) * smoothstep(0.1, 0.35, h) * 0.45);
        c += vec3(1.0, 0.8, 0.48) * (smoothstep(0.9986, 0.9992, s) * 0.8 + pow(s, 40.0) * 0.35 + pow(s, 5.0) * 0.16) * (1.0 - 0.85 * uWet);
        // Rain: an overcast of grey-blue, lighter toward the horizon.
        c = mix(c, mix(vec3(0.66, 0.67, 0.66), vec3(0.42, 0.47, 0.53), smoothstep(0.0, 0.7, h)), uWet * 0.8);
        c = mix(c, below, smoothstep(0.03, -0.05, dir.y));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  return (
    <mesh renderOrder={-2} scale={5000} material={material}>
      <sphereGeometry args={[1, 48, 24]} />
    </mesh>
  );
}

// Cumulus rendered in Blender (their light and shape), coloured here in three
// flat tones. They ring the world beyond the mountains, cross it at different
// speeds, and their edges boil slowly.
const CLOUDS = 46;
// The low layer: fewer, smaller, nearer clouds that cross the sky fast enough to see.
const LOW_CLOUDS = 10;
function Clouds({ low = false }) {
  const map = useLoader(THREE.TextureLoader, cloudsUrl);
  const count = low ? LOW_CLOUDS : CLOUDS;
  const geometry = useMemo(() => {
    const rand = mulberry32(low ? 16 : 15);
    const orbit = [];
    const shape = [];
    for (let i = 0; i < count; i++) {
      const high = !low && i % 3 === 0;
      const width = low ? 380 + rand() * 360 : high ? 1000 + rand() * 900 : 700 + rand() * 1100;
      const radius = low ? 1500 + rand() * 900 : 3000 + rand() * 1200;
      const height = low ? 260 + rand() * 240 : high ? 1100 + rand() * 1100 : 150 + rand() * 420;
      const speed = low ? 0.008 + rand() * 0.006 : 0.0012 + rand() * 0.0022;
      orbit.push(((i + rand() * 0.8) / count) * Math.PI * 2 * (low ? 1 : 3), radius, height, speed);
      shape.push(width, i % 6, rand() < 0.5 ? -1 : 1, rand());
    }
    const g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 0.5).translate(0, 0.25, 0));
    g.instanceCount = count;
    g.setAttribute("orbit", new THREE.InstancedBufferAttribute(new Float32Array(orbit), 4));
    g.setAttribute("shape", new THREE.InstancedBufferAttribute(new Float32Array(shape), 4));
    return g;
  }, []);
  const uniforms = useMemo(
    () => ({ uTime: clock, uWet: wet, uNoise: { value: tileNoise() }, map: { value: map }, sunDir: { value: new THREE.Vector3(...SUN_SKY).normalize() } }),
    [map]
  );
  const material = useShader({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms,
      vertexShader: `
        uniform float uTime; attribute vec4 orbit, shape;
        varying vec2 vUv, vCell; varying float vSeed, vSide, vUp; varying vec3 vDir;
        void main(){
          float a = orbit.x + uTime * orbit.w;
          vec3 out3 = vec3(cos(a), 0.0, -sin(a));
          vec3 right = vec3(-sin(a), 0.0, -cos(a));
          float breathe = 1.0 + 0.05 * sin(uTime * 0.06 + shape.w * 30.0);
          vec3 at = out3 * orbit.y + vec3(0.0, orbit.z, 0.0);
        vec2 size = position.xy * shape.x * vec2(1.0, breathe);
          vUv = vec2(shape.z > 0.0 ? uv.x : 1.0 - uv.x, uv.y);
          vCell = vec2(mod(shape.y, 2.0), 2.0 - floor(shape.y / 2.0));
          vSeed = shape.w; vSide = uv.x; vUp = uv.y; vDir = normalize(at + right * size.x + vec3(0.0, size.y, 0.0));
          vec4 mv = modelViewMatrix * vec4(at, 1.0);
        mv.xy += size; // square to the screen, so the bases stay level
        gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        uniform float uTime, uWet; uniform sampler2D map, uNoise; uniform vec3 sunDir;
        varying vec2 vUv, vCell; varying float vSeed, vSide, vUp; varying vec3 vDir;
        vec4 cloud(vec2 uv){ return texture2D(map, (vCell + clamp(uv, 0.01, 0.99)) / vec2(2.0, 3.0)); }
        void main(){
          vec2 boil = vec2(texture2D(uNoise, vUv * 0.9 + vSeed + uTime * vec2(0.004, -0.007)).r,
                           texture2D(uNoise, vUv.yx * 0.9 - vSeed + uTime * vec2(0.005, 0.006)).r) - 0.5;
          vec2 fine = vec2(texture2D(uNoise, vUv * 3.4 + vSeed - uTime * 0.012).r, texture2D(uNoise, vUv.yx * 3.4 + uTime * 0.01).r) - 0.5;
          vec4 t = cloud(vUv + boil * 0.075 + fine * 0.022);
          if (t.a < 0.02) discard;
          float l = t.r;
          // Three tones with soft-brushed borders, and a shaded flat base.
          l += (vUp - 0.3) * 0.22 + fine.x * 0.12;
          vec3 dark = vec3(0.47, 0.47, 0.5);
          vec3 body = vec3(0.8, 0.71, 0.58);
          vec3 lit = vec3(1.0, 0.94, 0.8);
          vec3 c = mix(dark, body, smoothstep(0.42, 0.7, l));
          c = mix(c, lit, smoothstep(0.7, 0.9, l));
          float sun = max(dot(vDir, sunDir), 0.0);
          c += (1.0 - smoothstep(0.35, 0.95, t.a)) * pow(sun, 6.0) * vec3(1.0, 0.85, 0.6) * 0.5; // backlit rim
          vec3 haze = vec3(0.86, 0.72, 0.5);
          c = mix(haze, c, smoothstep(0.0, 0.3, vDir.y) * 0.9);
          // Rain clouds: darker, greyer and denser.
          c = mix(c, vec3(dot(c, vec3(0.33))) * vec3(0.7, 0.72, 0.78), uWet * 0.85);
          gl_FragColor = vec4(c, min(1.0, smoothstep(0.08, 0.55, t.a) * (1.0 + 0.3 * uWet)) * smoothstep(0.0, 0.1, vUp));
        }`,
  });
  return <mesh geometry={geometry} frustumCulled={false} renderOrder={-1} material={material} />;
}

// Small flocks circling the town, wings beating in bursts.
const FLOCKS = 7;
const PER_FLOCK = 9;
function Birds() {
  const geometry = useMemo(() => {
    const rand = mulberry32(33);
    const g = new THREE.InstancedBufferGeometry();
    // Wing tips at x = ±1, nose toward +z.
    g.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0.5, -1, 0, -0.35, 0, 0, -0.25, 0, 0, 0.5, 0, 0, -0.25, 1, 0, -0.35, 0, 0.05, 0.75, -0.1, 0, -0.6, 0.1, 0, -0.6], 3));
    const flock = [];
    const spot = [];
    for (let f = 0; f < FLOCKS; f++) {
      const centre = [rand() * 6.28, 110 + rand() * 260, 58 + rand() * 60, (rand() < 0.5 ? -1 : 1) * (0.02 + rand() * 0.02)];
      for (let b = 0; b < PER_FLOCK; b++) {
        flock.push(...centre);
        spot.push((rand() - 0.5) * 26, (rand() - 0.5) * 9, (rand() - 0.5) * 26, rand() * 6.28);
      }
    }
    g.instanceCount = FLOCKS * PER_FLOCK;
    g.setAttribute("flock", new THREE.InstancedBufferAttribute(new Float32Array(flock), 4));
    g.setAttribute("spot", new THREE.InstancedBufferAttribute(new Float32Array(spot), 4));
    return g;
  }, []);
  const material = useShader({
      side: THREE.DoubleSide,
      uniforms: { uTime: clock, uMood: mood },
      vertexShader: `
        #include <common>
        #include <logdepthbuf_pars_vertex>
        uniform float uTime; attribute vec4 flock, spot; varying float vShade;
        void main(){
          float a = flock.x + uTime * flock.w;
          vec3 at = vec3(cos(a) * flock.y, flock.z + 6.0 * sin(uTime * 0.21 + flock.x), -sin(a) * flock.y);
          float dirn = sign(flock.w);
          vec3 ahead = vec3(-sin(a), 0.0, -cos(a)) * dirn;
          vec3 right = vec3(ahead.z, 0.0, -ahead.x);
          at += spot.xyz + vec3(sin(uTime * 0.5 + spot.w), sin(uTime * 0.7 + spot.w * 2.0), cos(uTime * 0.4 + spot.w)) * 1.6;
          float glide = smoothstep(-0.2, 0.5, sin(uTime * 0.6 + spot.w));
          float beat = sin(uTime * 9.0 + spot.w) * mix(0.12, 0.75, glide) + 0.18;
          vec3 p = right * position.x + ahead * position.z + vec3(0.0, position.y + abs(position.x) * beat, 0.0);
          vShade = abs(position.x);
          gl_Position = projectionMatrix * viewMatrix * vec4(at + p * 1.15, 1.0);
          #include <logdepthbuf_vertex>
        }`,
      fragmentShader: `
        #include <common>
        #include <logdepthbuf_pars_fragment>
        uniform float uMood; varying float vShade;
        void main(){
          #include <logdepthbuf_fragment>
          gl_FragColor = vec4(mix(mix(vec3(0.95), vec3(1.0, 0.82, 0.66), uMood), vec3(0.24, 0.27, 0.34), smoothstep(0.55, 0.8, vShade)), 1.0);
        }`,
  });
  return <mesh geometry={geometry} frustumCulled={false} material={material} />;
}
