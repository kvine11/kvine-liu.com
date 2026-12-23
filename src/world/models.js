// The Blender-built models (scripts/world-models.py), as plain geometries:
// { "house-a": { body, roof, glass }, … }. Suspends while loading; a failed
// load reaches WorldGate's error boundary, which opens the list.
import { useLoader } from "@react-three/fiber";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import townUrl from "./models/town.glb?url";

let town;
export function useTown() {
  const gltf = useLoader(GLTFLoader, townUrl, (loader) => loader.setMeshoptDecoder(MeshoptDecoder));
  town ??= unpack(gltf.scene);
  return town;
}

// The file stores packed integers with a scale on each node; the scene wants
// floats in metres.
export function unpack(scene) {
  scene.updateMatrixWorld(true);
  const models = {};
  scene.traverse((o) => {
    if (!o.isMesh) return;
    const g = new THREE.BufferGeometry();
    for (const [name, from] of Object.entries(o.geometry.attributes)) {
      const out = new Float32Array(from.count * from.itemSize);
      for (let i = 0; i < from.count; i++) for (let k = 0; k < from.itemSize; k++) out[i * from.itemSize + k] = from.getComponent(i, k);
      g.setAttribute(name, new THREE.BufferAttribute(out, from.itemSize));
    }
    g.setIndex(o.geometry.index);
    g.applyMatrix4(o.matrixWorld);
    let node = o;
    while (node.parent && node.parent !== scene) node = node.parent;
    (models[node.name] ??= {})[o.material.name] = g;
  });
  return models;
}
