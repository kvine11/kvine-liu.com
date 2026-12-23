// @vitest-environment node
import { readFile } from "node:fs/promises";
import { beforeAll, describe, expect, it } from "vitest";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { bands } from "../src/data/site";
import { slugify } from "../src/lib/slug";
import { KEEP, layoutWorld } from "../src/world/layout";
import { unpack } from "../src/world/models";
import { THEMES } from "../src/world/themes";

// The shipped file, read the way the browser reads it.
let town;
beforeAll(async () => {
  const file = await readFile("src/world/models/town.glb");
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const gltf = await loader.parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength), "");
  town = unpack(gltf.scene);
});
const boundsOf = (model) => {
  const box = new THREE.Box3();
  for (const g of Object.values(model)) {
    g.computeBoundingBox();
    box.union(g.boundingBox);
  }
  return box;
};

describe("the Blender models", () => {
  it("has every model the scene places, with a plain far version of each house", () => {
    const names = ["house-a", "house-b", "house-c", "house-d"].flatMap((n) => [n, `${n}-far`]);
    names.push("tower", "bell", "keep", "gate", "windmill", "sails", "tree", "poplar", "guardian", "wall-tower", "board");
    names.push(...layoutWorld(bands).landmarks.map((l) => l.model));
    for (const name of names) expect(town[name], name).toBeDefined();
  });

  // The scout stands on these: a floor off its pad would sink or float them.
  it("puts each landmark's floor at the height of its pad, across its middle", () => {
    for (const { model, pad } of layoutWorld(bands).landmarks) {
      const mesh = new THREE.Mesh(town[model].body, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
      for (const [x, z] of [[0.1, 0.1], [3, 3], [-3, 3], [3, -3], [-3, -3]]) {
        const [hit] = new THREE.Raycaster(new THREE.Vector3(x, pad.top + 20, z), new THREE.Vector3(0, -1, 0)).intersectObject(mesh);
        expect(hit.point.y, `${model} at ${x}, ${z}`).toBeCloseTo(pad.top, 1);
      }
    }
  });

  it("keeps houses near their authored plot, standing on the ground", () => {
    for (const name of ["house-a", "house-b", "house-c", "house-d"]) {
      const { min, max } = boundsOf(town[name]);
      expect(Math.abs(min.y), name).toBeLessThan(0.2);
      expect(Math.max(-min.x, max.x, -min.z, max.z), name).toBeLessThan(6.2);
    }
  });

  it("keeps the keep inside the box travel steers round", () => {
    const { min, max } = boundsOf(town.keep);
    expect(Math.max(-min.x, max.x, -min.z, max.z)).toBeLessThan(KEEP.half + 1.2);
    expect(max.y).toBeLessThan(KEEP.height + 5); // the finial may poke out
  });

  it("makes the far houses much lighter than the near ones", () => {
    const triangles = (m) => Object.values(m).reduce((n, g) => n + g.index.count / 3, 0);
    for (const name of ["house-a", "house-b", "house-c", "house-d"])
      expect(triangles(town[`${name}-far`])).toBeLessThan(triangles(town[name]) / 3);
  });
});

describe("landmark themes", () => {
  const slugs = layoutWorld(bands).landmarks.map((l) => l.slug);

  it("gives every entry its own set piece, and has none left over", () => {
    expect(Object.keys(THEMES).sort()).toEqual([...slugs].sort());
    for (const slug of slugs) expect(town[`kit-${slug}`], slug).toBeDefined();
  });

  it("puts every entry's skills on its boards, the only place they show", () => {
    for (const { title, tags } of bands.flatMap((band) => band.entries).filter((e) => e.tags)) {
      const lines = THEMES[slugify(title)].panels
        .flatMap((p) => p.lines.join("\n").replaceAll("\n[-] ", " ").split("\n"))
        .map((l) => l.replace(/^\[.\] /, ""));
      expect(lines, title).toEqual(expect.arrayContaining(["Skills", ...tags]));
    }
  });

  // The scout lands at the middle; the piece has to stay in front, on the pad.
  it("keeps each set piece on the terrace and clear of the landing spot", () => {
    for (const slug of slugs) {
      for (const part of Object.values(town[`kit-${slug}`])) {
        part.computeBoundingBox();
        const { min, max } = part.boundingBox;
        expect(max.z, slug).toBeLessThan(-2.4);
        expect(min.z, slug).toBeGreaterThan(-7);
        expect(Math.max(-min.x, max.x), slug).toBeLessThan(5.6);
        expect(min.y, slug).toBeGreaterThan(-0.2);
      }
    }
  });
});
