// The player: an original scout, a cartoon Kevin (not any show character).
// Geometry is in scout.js; this hangs it on the joints. `parts` gets the
// joints Rig poses (root, arms, elbows, legs, knees) and the cloak.
import { useMemo } from "react";
import * as THREE from "three";
import { toon } from "./paint";
import {
  CAPE_AT,
  ELBOW,
  HEAD,
  HIP,
  KNEE,
  SHOULDER,
  capeGeometry,
  scoutGeometry,
} from "./scout";
import { capeEmblem, scoutFace } from "./textures";

export default function Character({ parts }) {
  const geo = useMemo(() => scoutGeometry(), []);
  const cape = useMemo(() => capeGeometry(), []);
  const m = useMemo(
    () => ({
      body: toon({ ink: true, vertexColors: true, side: THREE.DoubleSide }),
      face: toon({ ink: true, map: scoutFace(), side: THREE.DoubleSide }),
      cape: toon({ ink: true, map: capeEmblem(), side: THREE.DoubleSide }),
    }),
    []
  );
  const set = (key) => (object) => {
    if (object) parts.current[key] = object;
  };

  const limb = (upper, lower, side, [x, y, z], joint) => (
    <group ref={set(upper)} position={[side * x, y, z]}>
      <mesh geometry={geo[upper]} material={m.body} castShadow />
      <group ref={set(lower)} position-y={joint}>
        <mesh geometry={geo[lower]} material={m.body} castShadow />
      </group>
    </group>
  );

  return (
    <group ref={set("root")}>
      <mesh geometry={geo.body} material={m.body} castShadow />
      <group position={HEAD}>
        <mesh geometry={geo.face} material={m.face} castShadow />
        <mesh geometry={geo.hair} material={m.body} castShadow />
      </group>
      {limb("armL", "elbowL", -1, SHOULDER, ELBOW)}
      {limb("armR", "elbowR", 1, SHOULDER, ELBOW)}
      {limb("legL", "kneeL", -1, HIP, KNEE)}
      {limb("legR", "kneeR", 1, HIP, KNEE)}
      <mesh
        ref={set("cape")}
        geometry={cape}
        position={CAPE_AT}
        material={m.cape}
        castShadow
        frustumCulled={false}
      />
    </group>
  );
}
