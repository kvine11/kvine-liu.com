// The painted finish, in one full-screen pass over the rendered scene. The
// world gets brushwork (a Kuwahara filter: each pixel takes the calmest of the
// four patches round it, so detail settles into dabs with clean edges) and no
// outlines; the scout stays crisp and gets ink lines, like a character cel laid
// over a painted background. Then one colour grade pulls both together.
import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

const vertexShader = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const fragmentShader = `
  uniform sampler2D tColor, tDepth; uniform vec2 texel; uniform vec3 ink; uniform float brush; varying vec2 vUv;
  float D(vec2 o) { return texture2D(tDepth, vUv + o * texel).x; }
  void main() {
    vec4 raw = texture2D(tColor, vUv);
    float d = D(vec2(0.0));
    // The scout writes alpha 1, solid scenery 0. Sky and smoke also write 1,
    // so distance (log depth, about 25 m) rules those out.
    float mark = raw.a;
    for (int i = 0; i < 4; i++) {
      vec2 o = i == 0 ? vec2(1.0, 0.0) : i == 1 ? vec2(-1.0, 0.0) : i == 2 ? vec2(0.0, 1.0) : vec2(0.0, -1.0);
      mark = max(mark, texture2D(tColor, vUv + o * texel).a);
    }
    mark = step(0.9, mark) * (1.0 - smoothstep(0.34, 0.38, min(d, D(vec2(1.0, 0.0)))));

    vec3 c = raw.rgb;
    #ifdef BRUSH
    if (mark < 0.5) {
      float best = 1e9;
      for (int q = 0; q < 4; q++) {
        vec2 dir = vec2(q == 0 || q == 2 ? 1.0 : -1.0, q < 2 ? 1.0 : -1.0);
        vec3 sum = vec3(0.0), sq = vec3(0.0);
        for (int x = 0; x < 3; x++) for (int y = 0; y < 3; y++) {
          vec3 k = min(texture2D(tColor, vUv + dir * vec2(float(x), float(y)) * texel * brush).rgb, vec3(2.0));
          sum += k; sq += k * k;
        }
        sum /= 9.0;
        vec3 spread = sq / 9.0 - sum * sum;
        float v = (spread.r + spread.g + spread.b) / (0.02 + dot(sum, sum));
        if (v < best) { best = v; c = sum; }
      }
    }
    #endif

    float cross = abs(D(vec2(1.0, 0.0)) + D(vec2(-1.0, 0.0)) + D(vec2(0.0, 1.0)) + D(vec2(0.0, -1.0)) - 4.0 * d);
    float diag = abs(D(vec2(1.0, 1.0)) + D(vec2(-1.0, -1.0)) + D(vec2(-1.0, 1.0)) + D(vec2(1.0, -1.0)) - 4.0 * d);
    float edge = smoothstep(0.0012, 0.0035, max(cross, diag * 0.5)) * mark;
    vec3 col = mix(c, ink * (0.4 + 0.6 * c), edge * 0.85);

    // Grade: quieter colour, cool umber shadows, cream lights.
    float l = dot(col, vec3(0.299, 0.587, 0.114));
    col = max(mix(vec3(l), col, 0.86), 0.0);
    col *= mix(vec3(1.02, 0.97, 0.96), vec3(1.05, 1.0, 0.92), smoothstep(0.02, 0.5, l));
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export default function Ink({ light = false }) {
  const { gl, scene, camera, size } = useThree();
  const dpr = gl.getPixelRatio();
  const target = useMemo(() => {
    const t = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    t.depthTexture = new THREE.DepthTexture(1, 1);
    return t;
  }, []);
  const pass = useMemo(() => {
    const material = new THREE.ShaderMaterial({
      uniforms: {
        tColor: { value: target.texture },
        tDepth: { value: target.depthTexture },
        texel: { value: new THREE.Vector2() },
        ink: { value: new THREE.Color("#2a1d17") },
        brush: { value: 1 },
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
  }, [target, light]);

  useEffect(() => {
    target.setSize(size.width * dpr, size.height * dpr);
    pass.material.uniforms.texel.value.set(1 / (size.width * dpr), 1 / (size.height * dpr));
    pass.material.uniforms.brush.value = 1.15 * dpr;
  }, [size, dpr, target, pass]);
  useEffect(() => () => target.dispose(), [target]);

  // Priority 1 takes over rendering from R3F.
  useFrame(() => {
    gl.setRenderTarget(target);
    gl.render(scene, camera);
    gl.setRenderTarget(null);
    gl.render(pass.quad, pass.camera);
  }, 1);
  return null;
}
