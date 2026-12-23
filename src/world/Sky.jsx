// Everything overhead: a dome painted in bands that runs day, dusk, night and
// dawn (daylight.js), heavy cumulus that billow as they cross and take the
// light of the hour, stars and a moon at night, birds, and one warm light.
import { useMemo, useRef } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import * as THREE from "three";
import cloudsUrl from "./models/clouds.webp?url";
import { mulberry32 } from "./layout";
import { clock, mood, useShader } from "./paint";
import { tileNoise } from "./textures";
import { wet } from "./weather";
import { daylight } from "./daylight";

const sunAt = (elevationDeg, scale = 1) => {
  const e = (elevationDeg * Math.PI) / 180;
  const flat = Math.hypot(0.36, 0.93);
  return [(0.36 / flat) * Math.cos(e) * scale, Math.sin(e) * scale, (-0.93 / flat) * Math.cos(e) * scale];
};
// The light that casts shadows stays put through the day, so shadows never
// swing; only its colour and strength follow the hour. The painted sun moves.
const LIGHT = sunAt(35, 400);

const HAZE = "#b8cad8";

// Shared by the dome and the clouds, rewritten each frame from daylight().
const color = (hex = "#000000") => ({ value: new THREE.Color(hex) });
const SKY = {
  zenith: color(), upper: color(), mid: color(), horizon: color(), glow: color(), belt: color(), below: color(HAZE),
  cloudLit: color(), cloudBody: color(), cloudDark: color(),
  sunDir: { value: new THREE.Vector3(...sunAt(42)).normalize() },
  moonDir: { value: new THREE.Vector3(-0.36, 0.64, 0.93).normalize() },
  stars: { value: 0 },
};
// daylight.js writes colours as you'd pick them (sRGB); the shaders work in linear.
const SRGB = THREE.SRGBColorSpace;
const COLOURS = ["zenith", "upper", "mid", "horizon", "glow", "belt", "cloudLit", "cloudBody", "cloudDark"];

// What rain does to the light: the sun dims, the sky light and the haze go grey.
const RAIN_SUN = 0.6;
const RAIN_SKY = new THREE.Color("#a9b2bf");
const RAIN_HAZE = new THREE.Color("#b9b7ae");

// In dev, ?hour=30 holds the cycle at that many seconds in (30 is night).
const HOUR = import.meta.env.DEV ? new URLSearchParams(window.location.search).get("hour") : null;

export function SkyAndLight({ still = false }) {
  const sun = useRef(null);
  const sky = useRef(null);
  const fog = useRef(null);
  useFrame(() => {
    const d = daylight(HOUR !== null ? Number(HOUR) : clock.value, still);
    const w = wet.value;
    const lit = 1 - d.stars * 0.8; // rain greys a night sky less than a day one
    for (const k of COLOURS) SKY[k].value.setRGB(...d[k], SRGB);
    SKY.stars.value = d.stars * (1 - w);
    SKY.sunDir.value.set(...sunAt(d.elevation)).normalize();
    mood.value = d.mood;
    SKY.below.value.setRGB(...d.haze, SRGB).lerp(RAIN_HAZE.clone().multiplyScalar(lit), w);
    if (fog.current) {
      fog.current.color.copy(SKY.below.value);
      fog.current.density = d.fog * (1 + w); // clear air by day, closing in with rain
    }
    if (sun.current) {
      sun.current.color.setRGB(...d.sun, SRGB);
      sun.current.intensity = d.sunPower * (1 - (1 - RAIN_SUN) * w);
    }
    if (sky.current) {
      sky.current.color.setRGB(...d.sky, SRGB).lerp(RAIN_SKY.clone().multiplyScalar(lit), w);
      sky.current.groundColor.setRGB(...d.ground, SRGB);
      sky.current.intensity = d.skyPower;
    }
  });
  return (
    <>
      <Dome />
      <Clouds />
      <Clouds low />
      <Birds />
      <fogExp2 ref={fog} attach="fog" args={[HAZE, 0.00155]} />
      <hemisphereLight ref={sky} args={["#c6d6e6", "#8f8466", 2]} />
      <directionalLight
        ref={sun}
        color="#fff1d6"
        position={LIGHT}
        intensity={3.2}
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

function Dome() {
  const material = useShader({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { uTime: clock, uWet: wet, uNoise: { value: tileNoise() }, ...SKY },
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform float uTime, uWet, stars; uniform sampler2D uNoise;
      uniform vec3 zenith, upper, mid, horizon, glow, belt, below, cloudBody, sunDir, moonDir; varying vec3 vDir;
      void main(){
        vec3 dir = normalize(vDir);
        float s = max(dot(dir, sunDir), 0.0);
        // Washes laid unevenly, so the bands never read as a gradient fill.
        float wash = texture2D(uNoise, dir.xz / (max(dir.y, 0.0) + 0.6) * 0.22 + uTime * 0.0006).r - 0.5;
        float h = dir.y + wash * 0.12 * smoothstep(0.0, 0.2, dir.y);
        // Four bands from the horizon up.
        vec3 c = mix(horizon, mid, smoothstep(0.0, 0.14, h));
        c = mix(c, upper, smoothstep(0.1, 0.42, h));
        c = mix(c, zenith, smoothstep(0.36, 0.95, h));
        // Toward the sun the low sky warms; away from it a cooler belt.
        float side = dot(normalize(dir.xz + 1e-4), normalize(sunDir.xz + 1e-4)) * 0.5 + 0.5;
        float low = 1.0 - smoothstep(0.0, 0.5, h);
        c = mix(c, belt, (1.0 - side) * low * 0.55);
        c = mix(c, glow, pow(side, 3.0) * low * 0.65);
        // A thin, broken veil of high cloud.
        c = mix(c, mix(cloudBody, glow, 0.4), smoothstep(0.06, 0.3, wash) * smoothstep(0.1, 0.35, h) * 0.3);
        // Stars, twinkling, and a moon.
        vec3 cell = floor(dir * 420.0);
        float r = fract(sin(dot(cell, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
        float twinkle = 0.55 + 0.45 * sin(uTime * (1.5 + r * 3.0) + r * 60.0);
        c += vec3(0.9, 0.93, 1.0) * step(0.9972, r) * twinkle * smoothstep(0.04, 0.3, h) * stars;
        float m = max(dot(dir, moonDir), 0.0);
        c += vec3(0.92, 0.94, 1.0) * (smoothstep(0.99955, 0.9998, m) * 0.9 + pow(m, 300.0) * 0.12) * stars;
        c += glow * (smoothstep(0.9986, 0.9992, s) * 0.8 + pow(s, 40.0) * 0.35 + pow(s, 5.0) * 0.16) * (1.0 - 0.85 * uWet);
        // Rain: an overcast of grey-blue, lighter toward the horizon, dimmer by night.
        float day = 1.0 - stars * 0.8;
        c = mix(c, mix(vec3(0.66, 0.67, 0.66), vec3(0.42, 0.47, 0.53), smoothstep(0.0, 0.7, h)) * day, uWet * 0.8);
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
    () => ({ uTime: clock, uWet: wet, uNoise: { value: tileNoise() }, map: { value: map }, ...SKY }),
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
        uniform float uTime, uWet; uniform sampler2D map, uNoise;
        uniform vec3 sunDir, glow, below, cloudLit, cloudBody, cloudDark;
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
          vec3 c = mix(cloudDark, cloudBody, smoothstep(0.42, 0.7, l));
          c = mix(c, cloudLit, smoothstep(0.7, 0.9, l));
          float sun = max(dot(vDir, sunDir), 0.0);
          c += (1.0 - smoothstep(0.35, 0.95, t.a)) * pow(sun, 6.0) * glow * 0.5; // backlit rim
          c = mix(below, c, smoothstep(0.0, 0.3, vDir.y) * 0.9);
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
      uniforms: { uTime: clock, uMood: mood, stars: SKY.stars },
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
        uniform float uMood, stars; varying float vShade;
        void main(){
          #include <logdepthbuf_fragment>
          gl_FragColor = vec4(mix(mix(vec3(0.95), vec3(1.0, 0.82, 0.66), uMood), vec3(0.24, 0.27, 0.34), smoothstep(0.55, 0.8, vShade)) * (1.0 - 0.8 * stars), 1.0); // dark against a night sky
        }`,
  });
  return <mesh geometry={geometry} frustumCulled={false} material={material} />;
}
