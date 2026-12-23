// Rain: the driver that runs the weather (weather.js) each frame, and the
// streaks themselves, in a box that follows the camera. The streaks move in
// the vertex shader, so they cost no per-frame JavaScript.
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { mulberry32 } from "./layout";
import { clock, useShader } from "./paint";
import { step, weather, wet } from "./weather";

// In dev, ?rain starts in full rain, to look at it without waiting.
const FORCE = import.meta.env.DEV && new URLSearchParams(window.location.search).has("rain");

export function Weather({ card, still }) {
  const state = useRef(null);
  useFrame((_, dt) => {
    if (FORCE) return void (wet.value = card ? 0 : 1);
    state.current = step(state.current ?? weather(), Math.min(dt, 0.1), { held: card != null, still });
    wet.value = state.current.wet;
  });
  return null;
}

const BOX = [80, 50, 80];
const COUNT = [4000, 2000, 0, 0]; // by quality level

export function Rain({ quality = 0 }) {
  const count = COUNT[quality] ?? 0;
  const mesh = useRef(null);
  const geometry = useMemo(() => {
    const rand = mulberry32(91);
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3));
    const drop = new Float32Array(4000 * 4);
    for (let i = 0; i < drop.length; i += 4) drop.set([rand() * BOX[0], rand() * BOX[1], rand() * BOX[2], 0.8 + rand() * 0.4], i);
    g.setAttribute("drop", new THREE.InstancedBufferAttribute(drop, 4));
    return g;
  }, []);
  geometry.instanceCount = count;
  const material = useShader({
    transparent: true,
    depthWrite: false,
    // Leave alpha alone: the Ink pass reads it to find the scout.
    blending: THREE.CustomBlending,
    blendSrc: THREE.SrcAlphaFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
    uniforms: { uTime: clock, uWet: wet, uBox: { value: new THREE.Vector3(...BOX) } },
    vertexShader: `
      #include <common>
      #include <logdepthbuf_pars_vertex>
      uniform float uTime; uniform vec3 uBox; attribute vec4 drop; varying float vAlong;
      void main(){
        vec3 cam = cameraPosition;
        vec3 at;
        at.x = cam.x + mod(drop.x - cam.x, uBox.x) - uBox.x * 0.5;
        at.z = cam.z + mod(drop.z - cam.z, uBox.z) - uBox.z * 0.5;
        at.y = cam.y + mod(drop.y - uTime * 16.0 * drop.w - cam.y, uBox.y) - uBox.y * 0.5;
        // A short streak, leaning a little with the wind, its width square to the screen.
        vec3 top = at + vec3(0.12, 1.0, 0.05) * position.y * 1.1;
        vec4 mv = viewMatrix * vec4(top, 1.0);
        mv.x += position.x * 0.03;
        vAlong = position.y;
        gl_Position = projectionMatrix * mv;
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader: `
      #include <common>
      #include <logdepthbuf_pars_fragment>
      uniform float uWet; varying float vAlong;
      void main(){
        #include <logdepthbuf_fragment>
        gl_FragColor = vec4(0.82, 0.86, 0.92, uWet * 0.5 * sin(vAlong * 3.1416));
      }`,
  });
  useFrame(() => {
    if (mesh.current) mesh.current.visible = count > 0 && wet.value > 0.001;
  });
  return <mesh ref={mesh} geometry={geometry} material={material} frustumCulled={false} renderOrder={2} />;
}
