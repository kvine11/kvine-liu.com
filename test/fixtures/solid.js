// The town as it's drawn, as triangles in a grid, so a test can ask what the
// scout's body touches. The placements mirror Scene.jsx.
import { readFile } from "node:fs/promises";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { wallTowers } from "../../src/world/layout";
import { unpack } from "../../src/world/models";

const CELL = 4;
const UP = new THREE.Vector3(0, 1, 0);

export async function solidTown(world) {
  const file = await readFile("src/world/models/town.glb");
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const gltf = await loader.parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength), "");
  const town = unpack(gltf.scene);

  const cells = new Map();
  const add = (what, geometry, matrix) => {
    const p = geometry.attributes.position;
    const index = geometry.index;
    const at = (i) => new THREE.Vector3().fromBufferAttribute(p, index ? index.getX(i) : i).applyMatrix4(matrix);
    for (let i = 0; i < (index ?? p).count; i += 3) {
      const tri = new THREE.Triangle(at(i), at(i + 1), at(i + 2));
      const box = new THREE.Box3().setFromPoints([tri.a, tri.b, tri.c]);
      for (let x = Math.floor((box.min.x - 1) / CELL); x <= (box.max.x + 1) / CELL; x++)
        for (let z = Math.floor((box.min.z - 1) / CELL); z <= (box.max.z + 1) / CELL; z++) {
          const key = `${x},${z}`;
          if (!cells.has(key)) cells.set(key, []);
          cells.get(key).push({ tri, box, what });
        }
    }
  };
  const put = (what, name, [x, y, z], yaw = 0, scale = [1, 1, 1]) => {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(UP, yaw), new THREE.Vector3(...scale));
    for (const g of Object.values(town[name])) add(what, g, m);
  };

  const id = new THREE.Matrix4();
  const lathe = (points) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), 256);
  for (const { wallRadius: R, wallHeight: H, wallThickness: t } of world.rings) {
    const [o, i] = [R + t / 2, R - t / 2];
    add("wall", lathe([[o + 1.4, 0], [o + 1.5, H - 2.6], [o + 0.5, H + 1.2], [o - 0.8, H + 1.2], [o - 0.8, H], [i, H], [i - 1.4, 0]]), id);
    add("walk", lathe([[i + 0.5, H + 0.7], [i - 1.6, H - 0.5], [i - 3.3, H - 1.9], [i - 2.65, H - 6.1], [i - 0.2, H - 8.2]]), id);
  }
  wallTowers(world.rings).forEach(({ at, yaw }) => put("wall tower", "wall-tower", at, yaw));
  put("gate", "gate", [world.rings[0].wallRadius + world.rings[0].wallThickness / 2 + 1, 0, 0], Math.PI / 2);
  put("keep", "keep", [0, 0, 0]);
  put("board", "board", world.board.position);
  for (const { position: p } of world.titans) put("guardian", "guardian", p, Math.atan2(p[0], p[2]));
  world.houses.filter((h) => h.kind !== "tower").forEach((h, i) => {
    const tall = h.size[1] >= 13;
    put("house", ["house-a", "house-b", "house-c", "house-d"][(tall ? 2 : 0) + (i % 2)], h.position, h.yaw, [h.size[0] / 9, h.size[1] / (tall ? 16 : 10.5), h.size[2] / 9]);
  });
  world.houses.filter((h) => h.kind === "tower").forEach((h) => {
    const s = h.size[1] / 27;
    put("bell tower", "tower", h.position, h.yaw, [1, s, 1]);
    put("bell tower", "bell", [h.position[0], s * 31.1, h.position[2]], h.yaw, [1.15, 1.15, 1.15]);
  });
  for (const l of world.landmarks) {
    put(l.slug, l.model, l.position);
    put(`${l.slug} set piece`, `kit-${l.slug}`, [l.position[0], l.pad.top, l.position[2]], l.view);
    add(`${l.slug} flagpole`, new THREE.CylinderGeometry(0.1, 0.14, 6, 8), id.clone().makeTranslation(l.position[0] + 5.5, l.pad.top + 3, l.position[2] + 5.5));
  }
  world.filler.forEach(({ position, scale: s }, i) => put("tree", i % 3 ? "tree" : "poplar", position, i * 2.4, [s, s * (0.9 + (i % 4) * 0.08), s]));

  // What a body standing at p touches: shins, waist and head, 0.45 m around.
  const near = new THREE.Vector3();
  const touches = ([x, y, z], radius = 0.45, heights = [0, 0.6, 1.2]) => {
    for (const { tri, box, what } of cells.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) ?? []) {
      if (y - radius > box.max.y || y + 1.2 + radius < box.min.y) continue;
      for (const h of heights) {
        const c = new THREE.Vector3(x, y + h, z);
        if (tri.closestPointToPoint(c, near).distanceTo(c) < radius) return what;
      }
    }
    return null;
  };
  return { town, touches };
}
