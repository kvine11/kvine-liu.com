// The painted finish, in one full-screen pass over the rendered scene. The
// world gets brushwork (a Kuwahara filter: each pixel takes the calmest of the
// four patches round it, so detail settles into dabs with clean edges) and no
// heavy outlines; the scout stays crisp and gets full ink lines, like a
// character cel laid over a painted background, and scenery gets lighter ones. Then one colour grade pulls both together.
import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { BLOOM_LAYER } from "./glow";

const vertexShader = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const PAINTED_GLSL = `
  uniform vec2 texel; uniform vec3 ink; uniform float brush, scenery, far;
  float D(vec2 uv, vec2 o) { return READ_DEPTH(uv + o * texel); }
  // The log depth buffer back to metres from the camera.
  float metres(float d) { return exp2(d * log2(far + 1.0)) - 1.0; }
  vec4 paint(vec2 uv) {
    vec4 raw = READ_COLOR(uv);
    float d = D(uv, vec2(0.0));
    float w = metres(d);
    // The scout writes alpha 1, solid scenery 0. Sky and smoke also write 1,
    // so distance (log depth, about 25 m) rules those out.
    float mark = raw.a;
    for (int i = 0; i < 4; i++) {
      vec2 o = i == 0 ? vec2(1.0, 0.0) : i == 1 ? vec2(-1.0, 0.0) : i == 2 ? vec2(0.0, 1.0) : vec2(0.0, -1.0);
      mark = max(mark, READ_COLOR(uv + o * texel).a);
    }
    mark = step(0.9, mark) * (1.0 - smoothstep(0.34, 0.38, min(d, D(uv, vec2(1.0, 0.0)))));

    vec3 c = raw.rgb;
    #ifdef BRUSH
    if (mark < 0.5) {
      // Dabs shrink up close, so near surfaces keep their detail.
      float r = brush * mix(0.25, 1.0, smoothstep(10.0, 120.0, w));
      float best = 1e9;
      for (int q = 0; q < 4; q++) {
        vec2 dir = vec2(q == 0 || q == 2 ? 1.0 : -1.0, q < 2 ? 1.0 : -1.0);
        vec3 sum = vec3(0.0), sq = vec3(0.0);
        for (int x = 0; x < 3; x++) for (int y = 0; y < 3; y++) {
          vec3 k = min(READ_COLOR(uv + dir * vec2(float(x), float(y)) * texel * r).rgb, vec3(2.0));
          sum += k; sq += k * k;
        }
        sum /= 9.0;
        vec3 spread = sq / 9.0 - sum * sum;
        float v = (spread.r + spread.g + spread.b) / (0.02 + dot(sum, sum));
        if (v < best) { best = v; c = sum; }
      }
    }
    #endif

    float cross = abs(D(uv, vec2(1.0, 0.0)) + D(uv, vec2(-1.0, 0.0)) + D(uv, vec2(0.0, 1.0)) + D(uv, vec2(0.0, -1.0)) - 4.0 * d);
    float diag = abs(D(uv, vec2(1.0, 1.0)) + D(uv, vec2(-1.0, -1.0)) + D(uv, vec2(-1.0, 1.0)) + D(uv, vec2(1.0, -1.0)) - 4.0 * d);
    float jump = smoothstep(0.0012, 0.0035, max(cross, diag * 0.5));
    // Scenery gets lighter ink lines than the scout, fading out by 300 m; never on the sky.
    float lines = max(mark, scenery * 0.55 * (1.0 - smoothstep(150.0, 300.0, w)) * step(d, 0.9999));
    vec3 col = mix(c, ink * (0.4 + 0.6 * c), jump * lines * 0.85);
    // Lit windows bleed light into the air round them.
    col += texture2D(tGlow, uv).rgb * glow;

    // Grade: quieter colour, cool umber shadows, cream lights.
    float l = dot(col, vec3(0.299, 0.587, 0.114));
    col = max(mix(vec3(l), col, 0.86), 0.0);
    col *= mix(vec3(1.02, 0.97, 0.96), vec3(1.05, 1.0, 0.92), smoothstep(0.02, 0.5, l));
    return vec4(col, 1.0);
  }`;

const fragmentShader = `
  uniform sampler2D tColor, tDepth, tGlow; uniform float glow; varying vec2 vUv;
  #define READ_COLOR(uv) texture2D(tColor, uv)
  #define READ_DEPTH(uv) texture2D(tDepth, uv).x
  ${PAINTED_GLSL}
  void main() {
    gl_FragColor = paint(vUv);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

// The glow: what is on BLOOM_LAYER, drawn small with everything else black (so
// walls still hide windows behind them), then blurred, and added in the pass.
const blurShader = `
  uniform sampler2D tInput; uniform vec2 step; uniform float threshold; varying vec2 vUv;
  void main() {
    vec3 sum = vec3(0.0);
    for (int i = -4; i <= 4; i++) {
      vec3 k = texture2D(tInput, vUv + step * float(i)).rgb;
      sum += max(k - threshold, 0.0) * exp(-float(i * i) / 8.0);
    }
    gl_FragColor = vec4(sum / 5.01, 1.0);
  }`;
const BLACK = new THREE.MeshBasicMaterial({ color: 0x000000, fog: false });
const GLOW_SCALE = 4; // the glow renders at a quarter of the screen

export default function Ink({ light = false, quality = 0 }) {
  const { gl, scene, camera, size } = useThree();
  const dpr = gl.getPixelRatio();
  const target = useMemo(() => {
    const t = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    t.depthTexture = new THREE.DepthTexture(1, 1);
    return t;
  }, []);
  const bloom = useMemo(() => {
    const opts = { type: THREE.HalfFloatType };
    const make = () => new THREE.WebGLRenderTarget(1, 1, opts);
    const material = new THREE.ShaderMaterial({
      uniforms: { tInput: { value: null }, step: { value: new THREE.Vector2() }, threshold: { value: 0 } },
      vertexShader,
      fragmentShader: blurShader,
      depthTest: false,
      depthWrite: false,
    });
    const quad = new THREE.Scene();
    quad.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));
    return { scene: make(), a: make(), b: make(), quad, material, clear: new THREE.Color() };
  }, []);
  const pass = useMemo(() => {
    const material = new THREE.ShaderMaterial({
      uniforms: {
        tColor: { value: target.texture },
        tDepth: { value: target.depthTexture },
        texel: { value: new THREE.Vector2() },
        ink: { value: new THREE.Color("#2a1d17") },
        brush: { value: 1 },
        scenery: { value: 1 },
        far: { value: camera.far },
        tGlow: { value: bloom.b.texture },
        glow: { value: 0 },
      },
      defines: light ? {} : { BRUSH: 1 }, // 36 texture reads a pixel: too many for a phone
      vertexShader,
      fragmentShader,
      depthTest: false,
      depthWrite: false,
    });
    const quad = new THREE.Scene();
    quad.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));
    return { quad, camera: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), material };
  }, [target, light, camera, bloom]);

  useEffect(() => {
    target.setSize(size.width * dpr, size.height * dpr);
    pass.material.uniforms.texel.value.set(1 / (size.width * dpr), 1 / (size.height * dpr));
    pass.material.uniforms.brush.value = 1.15 * dpr;
    const [w, h] = [Math.ceil((size.width * dpr) / GLOW_SCALE), Math.ceil((size.height * dpr) / GLOW_SCALE)];
    for (const t of [bloom.scene, bloom.a, bloom.b]) t.setSize(w, h);
  }, [size, dpr, target, pass, bloom]);
  // Phones and slow machines go without the glow.
  const glows = quality < 1;
  useEffect(() => {
    pass.material.uniforms.glow.value = glows ? 1.4 : 0;
  }, [pass, glows]);
  useEffect(() => () => [target, bloom.scene, bloom.a, bloom.b].forEach((t) => t.dispose()), [target, bloom]);

  const blur = (from, to, x, y, threshold) => {
    const u = bloom.material.uniforms;
    u.tInput.value = from.texture;
    u.step.value.set(x / from.width, y / from.height);
    u.threshold.value = threshold;
    gl.setRenderTarget(to);
    gl.render(bloom.quad, pass.camera);
  };

  // Priority 1 takes over rendering from R3F.
  useFrame(() => {
    gl.setRenderTarget(target);
    gl.render(scene, camera);
    if (glows) {
      // The same frame's shadows serve both draws.
      const [auto, mask, bg] = [gl.shadowMap.autoUpdate, camera.layers.mask, scene.background];
      gl.shadowMap.autoUpdate = false;
      scene.background = null;
      gl.setRenderTarget(bloom.scene);
      const [clear, alpha] = [gl.getClearColor(bloom.clear), gl.getClearAlpha()];
      gl.setClearColor(0x000000, 1);
      gl.clear();
      gl.setClearColor(clear, alpha);
      scene.overrideMaterial = BLACK;
      gl.render(scene, camera);
      scene.overrideMaterial = null;
      camera.layers.set(BLOOM_LAYER);
      gl.autoClear = false;
      gl.render(scene, camera);
      gl.autoClear = true;
      camera.layers.mask = mask;
      scene.background = bg;
      gl.shadowMap.autoUpdate = auto;
      blur(bloom.scene, bloom.a, 1.5, 0, 0.45);
      blur(bloom.a, bloom.b, 0, 1.5, 0);
      blur(bloom.b, bloom.a, 3, 0, 0);
      blur(bloom.a, bloom.b, 0, 3, 0);
    }
    gl.setRenderTarget(null);
    gl.render(pass.quad, pass.camera);
  }, 1);
  return null;
}
