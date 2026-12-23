// The painted finish: soft, brush-mottled light with cloud shadows and wind
// for the world, hard cel bands for the scout (`ink`). All of it runs on the
// GPU from one clock, so moving things cost no per-frame React or matrix work.
import { useState } from "react";
import * as THREE from "three";
import { tileNoise } from "./textures";
import { wet } from "./weather";

// `clock` drives every ambient motion (World holds it still for reduced
// motion). `mood` warms windows, smoke and petals: 0 is noon, 1 is sunset.
export const clock = { value: 0 };
export const mood = { value: 0.5 };
export function tick(dt) {
  clock.value += dt;
}

const ramp = (steps, filter) => {
  const t = new THREE.DataTexture(new Uint8Array(steps.flatMap((k) => [k, k, k, 255])), steps.length, 1, THREE.RGBAFormat);
  t.minFilter = t.magFilter = filter;
  t.needsUpdate = true;
  return t;
};
const CEL = ramp([118, 170, 226, 255], THREE.NearestFilter);
// A wash: light rolls off in a long soft gradient, and never to black.
const WASH = ramp([84, 94, 110, 134, 166, 200, 230, 248, 255], THREE.LinearFilter);

const noiseMap = { get value() { return tileNoise(); } };

// Shader snippets each kind of motion adds after <begin_vertex>.
const MOTION = {
  // Leaves: the crown leans with gusts, the cards flutter.
  sway: `
    vec3 root = instanceMatrix[3].xyz;
    float gust = texture2D(uNoise, root.xz / 260.0 - uTime * vec2(0.02, 0.008)).r;
    float bend = pow(max(position.y, 0.0) / 8.0, 1.6) * (0.12 + gust * 0.5);
    transformed.x += bend * sin(uTime * 1.1 + root.x * 0.1) + bend * 0.5;
    transformed.z += bend * 0.6 * sin(uTime * 0.9 + root.z * 0.1);
    transformed += normal * 0.07 * sin(uTime * 3.2 + dot(position, vec3(2.1, 3.7, 1.9)));`,
  // Grass and flowers: a wave of wind runs across the field.
  grass: `
    vec3 root = instanceMatrix[3].xyz;
    float gust = texture2D(uNoise, root.xz / 90.0 - uTime * vec2(0.07, 0.03)).r;
    float tip = position.y * position.y * (0.25 + 1.5 * gust * gust);
    transformed.x += tip * (0.7 + 0.3 * sin(uTime * 3.0 + root.x));
    transformed.z += tip * 0.45 * sin(uTime * 2.3 + root.z * 1.3);`,
  // Windmill sails turn about their own z axis.
  spin: `
    float a = uTime * (0.45 + 0.2 * fract(instanceMatrix[3].x * 0.37)) + instanceMatrix[3].z;
    mat2 turn = mat2(cos(a), sin(a), -sin(a), cos(a));
    transformed.xy = turn * transformed.xy;
    objectNormal.xy = turn * objectNormal.xy;`,
  // Bells ring for a while, then rest.
  bell: `
    float ring = fract(uTime / 26.0 + instanceMatrix[3].x * 0.013);
    float a = sin(uTime * 3.4) * 0.6 * smoothstep(0.0, 0.05, ring) * (1.0 - smoothstep(0.2, 0.42, ring));
    transformed.xy = mat2(cos(a), sin(a), -sin(a), cos(a)) * transformed.xy;`,
  // Cloth: flags flap from the pole (x = 0), banners hang from the top.
  flag: `
    float wk = clamp(position.x / 2.6, 0.0, 1.0);
    transformed.z += sin(position.x * 2.2 + position.y * 1.3 - uTime * 4.0) * 0.35 * wk;`,
  banner: `
    float wk = clamp(-position.y / 6.0, 0.0, 1.0);
    transformed.z += (0.5 + 0.5 * sin(position.x * 1.4 + position.y * 1.3 - uTime * 2.6)) * 0.42 * wk;`,
};

// Extra colour work, given vPaint (world position) and diffuseColor.
const COLOR = {
  // Rain-streaked, sun-bleached masonry.
  streak: `
    float along = atan(vPaint.z, vPaint.x) * 60.0;
    float run = texture2D(uNoise, vec2(along * 0.21, vPaint.y * 0.012)).r;
    float wash = texture2D(uNoise, vec2(along * 0.03, vPaint.y * 0.02)).r;
    diffuseColor.rgb *= 0.7 + 0.34 * run + 0.28 * wash;
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.72, 0.82, 0.62), smoothstep(9.0, 0.0, vPaint.y + run * 8.0 - 3.0) * 0.7);`,
  // The great walls, as the anime paints them: one smooth pale surface in
  // faint courses, cooler and lighter toward the top, stained at the foot.
  wall: `
    float along = atan(vPaint.z, vPaint.x) * 60.0;
    float run = texture2D(uNoise, vec2(along * 0.12, vPaint.y * 0.01)).r;
    float wash = texture2D(uNoise, vec2(along * 0.02, vPaint.y * 0.015)).r;
    diffuseColor.rgb *= 0.9 + 0.12 * run + 0.1 * wash;
    float course = abs(fract(vPaint.y / 5.6) - 0.5);
    diffuseColor.rgb *= 1.0 - 0.06 * smoothstep(0.46, 0.5, course);
    diffuseColor.rgb *= mix(vec3(0.84, 0.82, 0.76), vec3(0.96, 0.97, 1.0), smoothstep(0.0, 34.0, vPaint.y));
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.74, 0.8, 0.64), smoothstep(6.0, 0.0, vPaint.y + run * 5.0 - 2.0) * 0.55);`,
  // Rain streaks and lichen on carved stone.
  statue: `
    float rain = texture2D(uNoise, vec2((vPaint.x + vPaint.z) * 0.12, vPaint.y * 0.014)).r;
    float lichen = texture2D(uNoise, vPaint.xy * 0.045 + vPaint.z * 0.05).r;
    diffuseColor.rgb *= 0.72 + 0.5 * rain;
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.7, 0.74, 0.46), smoothstep(0.52, 0.68, lichen) * 0.6);`,
  // Window panes: mullions, a sky reflection up the glass, some lit inside.
  glass: `
    float id = vColor.r;
    vec2 pane = abs(fract(vPane * 2.0) - 0.5);
    float lit = step(mix(0.88, 0.45, uMood), fract(id * 7.3 + vRoot * 0.37));
    float flicker = 0.9 + 0.1 * sin(uTime * (2.0 + id * 5.0) + id * 40.0) * sin(uTime * 5.3 + vRoot);
    vec3 sky = mix(vec3(0.06, 0.062, 0.066), vec3(0.34, 0.36, 0.33), smoothstep(0.2, 1.1, vPane.y + vPane.x * 0.35));
    vec3 glow = vec3(1.0, 0.56, 0.17) * (0.85 + 0.45 * uMood) * flicker;
    diffuseColor.rgb = mix(sky, glow, lit);
    totalEmissiveRadiance += glow * lit * 0.55;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.1, 0.06, 0.04), step(0.45, max(pane.x, pane.y)));`,
};

// A material with the shared finish. motion and look name the
// snippets above; mottle is how strongly the brushwork shows; extra lets a
// caller add its own colour snippet and uniforms (the land does).
// ink marks the scout: cel bands, and outlines from the Ink pass, which reads
// the mark from the alpha channel.
// grounded darkens each thing toward its own foot, as light does near the
// ground: on for everything but the land, the grass and the scout.
export function toon({ motion, look, mottle = 0, extra, ink = false, grounded = !ink && motion !== "grass" && !extra, ...params } = {}) {
  const m = new THREE.MeshToonMaterial({ gradientMap: ink ? CEL : WASH, ...params });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uTime: clock, uMood: mood, uWet: wet, uNoise: noiseMap }, extra?.uniforms);
    const head = `uniform float uTime, uMood, uWet; uniform sampler2D uNoise; varying vec3 vPaint; varying float vRoot, vLift;
      ${look === "glass" ? "varying vec2 vPane;" : ""}\n`;
    let v = head + shader.vertexShader;
    if (motion === "spin") {
      // Normals turn too, so spin runs before they're transformed.
      v = v.replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>\nvec3 transformed = vec3(position);\n${MOTION.spin}`)
        .replace("#include <begin_vertex>", "");
    } else if (motion) {
      v = v.replace("#include <begin_vertex>", `#include <begin_vertex>\n${MOTION[motion]}`);
    }
    shader.vertexShader = v.replace(
      "#include <project_vertex>",
      `#include <project_vertex>
      vec4 painted = vec4(transformed, 1.0);
      vRoot = 0.0;
      #ifdef USE_INSTANCING
        painted = instanceMatrix * painted;
        vRoot = instanceMatrix[3].x + instanceMatrix[3].z;
      #endif
      vPaint = (modelMatrix * painted).xyz;
      #ifdef USE_INSTANCING
        vLift = vPaint.y - (modelMatrix * vec4(instanceMatrix[3].xyz, 1.0)).y;
      #else
        vLift = vPaint.y - modelMatrix[3].y;
      #endif
      ${look === "glass" ? "vPane = uv;" : ""}`
    );
    shader.fragmentShader =
      head +
      (extra?.head ?? "") +
      shader.fragmentShader
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
          ${mottle ? `{ float brush = texture2D(uNoise, vPaint.xz * 0.11 + vPaint.y * vec2(0.13, 0.07)).r;
            diffuseColor.rgb *= 1.0 + (brush - 0.5) * ${mottle.toFixed(2)}; }` : ""}
          ${extra?.color ?? ""}
          ${grounded ? "diffuseColor.rgb *= mix(0.74, 1.0, smoothstep(0.0, 7.0, vLift));" : ""}
          // Rain: everything darkens a little and cools.
          diffuseColor.rgb *= mix(vec3(1.0), vec3(0.8, 0.83, 0.88), uWet);`
        )
        .replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
          ${look ? COLOR[look] : ""}
          // A wet sheen at grazing angles.
          totalEmissiveRadiance += uWet * 0.07 * vec3(0.8, 0.85, 0.92) * pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 3.0);`
        )
        .replace(
          "#include <lights_fragment_end>",
          `#include <lights_fragment_end>
          { // Cloud shadows, drifting with the clouds.
            vec2 at = vPaint.xz / 900.0 + uTime * vec2(0.009, 0.004);
            float cover = texture2D(uNoise, at).r + (texture2D(uNoise, at * 3.1).r - 0.5) * 0.35;
            reflectedLight.directDiffuse *= 1.0 - 0.45 * smoothstep(0.5, 0.66, cover);
          }
          ${ink ? "" : `// Warm where the sun falls, cool where only the sky reaches, as in a painted background.
          reflectedLight.directDiffuse *= vec3(1.05, 1.0, 0.93);
          reflectedLight.indirectDiffuse *= vec3(0.86, 0.95, 1.14);`}`
        )
        .replace("#include <opaque_fragment>", `#include <opaque_fragment>${ink || params.transparent ? "" : "\ngl_FragColor.a = 0.0;"}`);
  };
  m.customProgramCacheKey = () => [motion, look, mottle, ink, grounded, extra?.key].join("|");
  return m;
}

// A custom shader material, built directly: passed as a JSX prop, its
// uniforms would be copied and stop following the shared clock.
export function useShader(params) {
  return useState(() => new THREE.ShaderMaterial(params))[0];
}
