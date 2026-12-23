// @vitest-environment node
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import {
  HIP,
  KNEE,
  capeGeometry,
  scoutGeometry,
  updateCape,
} from "../src/world/scout";

const geo = scoutGeometry();

describe("scout geometry", () => {
  it("builds every part with finite positions", () => {
    expect(Object.keys(geo)).toHaveLength(11);
    for (const [name, g] of Object.entries(geo)) {
      expect(g, name).toBeTruthy();
      expect(g.attributes.position.array.every(Number.isFinite), name).toBe(
        true
      );
    }
  });

  it("paints the face on the front of the head", () => {
    const { position, uv } = geo.face.attributes;
    let painted = 0;
    for (let i = 0; i < position.count; i++) {
      if (Math.abs(uv.getX(i) - 0.5) > 0.2) continue; // outside the features
      painted++;
      expect(position.getZ(i)).toBeLessThan(0.011);
    }
    expect(painted).toBeGreaterThan(50);
  });

  it("faces the same way on both sides, so light falls alike", () => {
    // Does a triangle's winding agree with its vertex normals?
    const agreement = (g) => {
      const [a, b, c, n] = [0, 1, 2, 3].map(() => new THREE.Vector3());
      const { position, normal } = g.attributes;
      let sum = 0;
      for (let i = 0; i < g.index.count; i += 3) {
        const [p, q, r] = [0, 1, 2].map((k) => g.index.getX(i + k));
        a.fromBufferAttribute(position, p);
        b.fromBufferAttribute(position, q).sub(a);
        c.fromBufferAttribute(position, r).sub(a);
        b.cross(c);
        for (const v of [p, q, r])
          sum += b.dot(n.fromBufferAttribute(normal, v));
      }
      return sum;
    };
    for (const joint of ["arm", "elbow", "leg", "knee"]) {
      expect(agreement(geo[`${joint}R`]), joint).toBeGreaterThan(0);
      expect(agreement(geo[`${joint}L`]), joint).toBeCloseTo(
        agreement(geo[`${joint}R`]),
        5
      );
    }
  });

  it("stands with its soles where a pad's surface is", () => {
    for (const knee of [geo.kneeL, geo.kneeR]) {
      knee.computeBoundingBox();
      expect(HIP[1] + KNEE + knee.boundingBox.min.y).toBeCloseTo(-0.95, 3);
    }
  });
});

describe("the cloak", () => {
  const depth = (g) => {
    g.computeBoundingBox();
    return g.boundingBox.max.z;
  };

  it("keeps its curve at rest and streams back at speed", () => {
    const geometry = capeGeometry();
    const hanging = depth(geometry);
    updateCape({ geometry }, 0, 1);
    expect(Math.abs(depth(geometry) - hanging)).toBeLessThan(0.03);
    updateCape({ geometry }, 40, 1);
    expect(depth(geometry)).toBeGreaterThan(hanging + 0.4);
  });
});
