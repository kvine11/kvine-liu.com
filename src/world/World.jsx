import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import { bands } from "../data/site";
import { cameraFloor, fovFor, layoutWorld, liftSign, ringOf } from "./layout";
import { hopPosition, padOf, planTravel, stepStop } from "./travel";
import { PALETTE } from "./palette";
import { Board, Farms, Houses, Keep, Land, Landmark, Titans, Trees, Walls } from "./Scene";
import { SkyAndLight } from "./Sky";
import { Rain, Weather } from "./Rain";
import Life from "./Life";
import { clock, tick } from "./paint";
import Character from "./Character";
import { NOZZLE, VENT, updateCape } from "./scout";
import { puff } from "./textures";
import Card from "./Card";
import Crest from "../components/Crest";
import Icon from "../components/Icon";
import ScoutMark from "../components/ScoutMark";
import MusicToggle from "../components/MusicToggle";
import { KEYCAP } from "../lib/styles";
import Ink from "./Ink";


const LOOK = 0.004;
const CAMERA_BACK = 7;
const CAMERA_UP = 2.2;

const aimOf = (yaw, pitch) => [
  -Math.sin(yaw) * Math.cos(pitch),
  Math.sin(pitch),
  -Math.cos(yaw) * Math.cos(pitch),
];

// Movement is guided only (no free running): pick a place in the sidebar,
// click a sign, or step through with Previous / Next.
export default function World({ target, reducedMotion, onFail, onList, onReady, onHere }) {
  const world = useMemo(() => layoutWorld(bands), []);
  const touch = useMemo(() => window.matchMedia?.("(pointer: coarse)").matches ?? false, []);
  const [card, setCard] = useState(null);
  const [here, setHere] = useState(null); // where you are, or where you're headed
  const [ring, setRing] = useState("field");
  // Quality steps down (0 to 3) when frames run slow; touch starts one down.
  const [quality] = useState(touch ? 1 : 0);
  const [placesOpen, setPlacesOpen] = useState(false);
  const wrapper = useRef(null);
  const canvasEl = useRef(null);
  const alive = useRef(true);
  const sim = useRef({
    position: [...world.start.position],
    travel: null,
    yaw: world.start.facing,
    pitch: 0.25,
    here: null,
    settle: null, // the yaw to ease round to after landing
    ring: "field",
    card: null,
  });

  const openCard = useCallback(
    (id) => {
      sim.current.card = id;
      setCard(id);
    },
    []
  );

  const closeCard = useCallback(
    (refocus = true) => {
      sim.current.card = null;
      setCard(null);
      if (refocus) wrapper.current?.focus();
    },
    []
  );

  const arrive = useCallback(
    (id) => {
      const pad = padOf(world, id);
      if (!pad) return;
      const s = sim.current;
      s.position = [pad.center[0], pad.top + 0.5, pad.center[2]];
      s.travel = null;
      s.here = id;
      s.settle = world.landmarks.find((l) => l.slug === id)?.view ?? null;
      setHere(id);
      openCard(id);
    },
    [world, openCard]
  );

  const travelTo = useCallback(
    (id) => {
      const s = sim.current;
      if (!id || s.travel) return;
      if (s.card) closeCard(false);
      if (id === s.here) return openCard(id);
      setPlacesOpen(false);
      if (reducedMotion) return arrive(id);
      s.here = id;
      s.settle = null;
      setHere(id);
      s.travel = { id, hops: planTravel(world, s.position, id).hops, i: 0, t: 0 };
    },
    [world, reducedMotion, arrive, openCard, closeCard]
  );

  // "Skip to list" opens the list here, whether or not the card is still open.
  useEffect(() => onHere?.(here), [here, onHere]);

  // You start at the notice board with About Kevin open; a ?world#slug deep
  // link opens straight at that landmark instead.
  useEffect(() => {
    arrive(target ?? "board");
  }, [target, arrive]);

  // Unmounting forces a context loss in R3F's teardown; that's a deliberate
  // switch to the list, not a failure.
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      canvasEl.current?.removeEventListener("webglcontextlost", lost);
    };
  }, []);
  function lost(event) {
    event.preventDefault();
    if (alive.current) onFail();
  }

  useEffect(() => {
    const keydown = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return; // leave browser shortcuts alone
      const s = sim.current;
      if (e.code === "Escape" && s.card) return closeCard();
      if (e.code === "KeyL") return onList(s.here === "board" ? null : s.here);
      if (e.code === "ArrowRight" || e.code === "KeyN") travelTo(stepStop(s.here, world, 1));
      if (e.code === "ArrowLeft" || e.code === "KeyP") travelTo(stepStop(s.here, world, -1));
    };
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, [world, travelTo, closeCard, onList]);

  // Drag anywhere on the scene to look around.
  const drag = useRef(null);
  const look = {
    onPointerDown: (e) => {
      drag.current = [e.clientX, e.clientY];
      e.currentTarget.setPointerCapture?.(e.pointerId);
    },
    onPointerUp: () => (drag.current = null),
    onPointerCancel: () => (drag.current = null),
    onPointerMove: (e) => {
      if (!drag.current) return;
      const s = sim.current;
      s.settle = null;
      s.yaw -= (e.clientX - drag.current[0]) * LOOK;
      s.pitch = Math.max(-0.6, Math.min(1.1, s.pitch - (e.clientY - drag.current[1]) * LOOK));
      drag.current = [e.clientX, e.clientY];
    },
  };

  const markers = useMemo(
    () => [
      // Neighbouring signs hang at two heights, so long names overlap less.
      ...world.landmarks.map((l, i) => ({ id: l.slug, label: l.title, at: [l.position[0], 48 + (i % 2) * 9, l.position[2]], ring: l.ring })),
      { id: "board", label: "About Kevin", at: [world.board.position[0], 6, world.board.position[2]], ring: -1 },
    ],
    [world]
  );

  return (
    <div
      ref={wrapper}
      aria-label="3D world"
      tabIndex={-1}
      className="absolute inset-0 outline-none select-none"
    >
      <div className="absolute inset-0 cursor-grab touch-none active:cursor-grabbing" {...look}>
        <Canvas
          aria-hidden="true"
          shadows
          dpr={[1, touch ? 1.5 : 2]}
          camera={{ fov: 68, near: 0.3, far: 6000 }}
          gl={{ logarithmicDepthBuffer: true }} // 0.3 m to 6 km in one view: a linear depth buffer flickers
          onCreated={({ gl }) => {
            gl.toneMapping = THREE.NeutralToneMapping; // keeps painted colours from shifting
            gl.toneMappingExposure = 1;
            canvasEl.current = gl.domElement;
            gl.domElement.addEventListener("webglcontextlost", lost);
          }}
        >
          <SkyAndLight still={reducedMotion} />
          <Land />
          <Walls rings={world.rings} />
          <Houses houses={world.houses} />
          <Trees trees={world.filler} woods={world.woods} />
          <Farms farms={world.farms} />
          <Keep />
          <Life world={world} light={touch} />
          <Weather card={card} still={reducedMotion} />
          <Rain quality={quality} />
          <Titans titans={world.titans} />
          <Board board={world.board} />
          {world.landmarks.map((l, i) => (
            <Landmark key={l.slug} landmark={l} index={i} />
          ))}
          <Rig world={world} sim={sim} still={reducedMotion} onReady={onReady} onFail={onFail} onArrive={arrive} onRing={setRing} />
          <Markers markers={markers} ring={ring} sim={sim} onPick={travelTo} dim={card !== null} />
          <Ink light={touch} quality={quality} />
        </Canvas>
        {/* A soft vignette, like a painted frame's falloff. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ background: "radial-gradient(ellipse at center, transparent 60%, rgba(30, 28, 36, 0.3))" }}
        />
      </div>

      {/* The scout: home to the notice board, About Kevin. */}
      <button
        type="button"
        onClick={() => travelTo("board")}
        aria-label="Home: about Kevin"
        title="Home"
        className="glass absolute top-4 left-4 z-10 grid h-11 w-11 cursor-pointer place-items-center rounded-full transition-transform duration-150 ease-out hover:-translate-y-0.5"
      >
        <ScoutMark />
      </button>
      <MusicToggle className="glass absolute top-4 left-18 z-10" />
      <Places world={world} here={here} open={placesOpen} onOpen={setPlacesOpen} onPick={travelTo} />

      <div className="absolute inset-x-3 bottom-3 z-10 flex items-center justify-center md:bottom-4">
        {/* The gap in the middle holds WorldGate's "Skip to list". */}
        <div className="glass grid w-full max-w-md grid-cols-[1fr_7rem_1fr] items-center p-1.5 md:grid-cols-[1fr_10rem_1fr]">
          <button type="button" onClick={() => travelTo(stepStop(sim.current.here, world, -1))} className={BAR_BUTTON}>
            <kbd className={`${KEYCAP} max-[379px]:hidden`}><Icon name="left" /></kbd>
            Previous
          </button>
          <button type="button" onClick={() => travelTo(stepStop(sim.current.here, world, 1))} className={`${BAR_BUTTON} col-start-3 justify-self-end`}>
            Next
            <kbd className={`${KEYCAP} max-[379px]:hidden`}><Icon name="right" /></kbd>
          </button>
        </div>
      </div>

      {card && <Card id={card} onClose={closeCard} />}
    </div>
  );
}

const BAR_BUTTON =
  "flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-3 text-[17px] whitespace-nowrap text-ink transition-colors duration-150 ease-out hover:text-accent";

// Every place in the world, grouped by wall, folded into a small tab. It opens
// while a mouse is over it, or on a tap or Enter where there's no hover.
// Picking a place swings you there and folds it away. For a mouse the tab melts
// into the panel; a tap or a key needs it to stay, to close the panel again.
function Places({ world, here, open, onOpen, onPick }) {
  const [byMouse, setByMouse] = useState(false);
  const groups = [
    { title: "Start", ring: -1, items: [{ id: "board", label: "About Kevin" }] },
    ...bands.map((band, ring) => ({
      title: band.name,
      ring,
      items: world.landmarks.filter((l) => l.ring === ring).map((l) => ({ id: l.slug, label: l.title })),
    })),
  ];
  return (
    <div
      className="absolute top-4 right-4 z-10 md:right-auto md:left-32"
      onPointerEnter={(e) => {
        if (e.pointerType !== "mouse") return;
        setByMouse(true);
        onOpen(true);
      }}
      onPointerLeave={(e) => e.pointerType === "mouse" && onOpen(false)}
      onBlur={(e) => e.relatedTarget && !e.currentTarget.contains(e.relatedTarget) && onOpen(false)}
      onKeyDown={(e) => e.key === "Escape" && onOpen(false)}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls="places"
        // A mouse has already opened it by hovering, so its click changes nothing.
        onClick={(e) => {
          if (e.nativeEvent.pointerType === "mouse") return;
          setByMouse(false);
          onOpen(!open);
        }}
        className={`${open && byMouse ? "opacity-0" : ""} glass min-h-11 cursor-pointer px-5 font-display text-[17px] text-ink transition-opacity duration-150 ease-out`}
      >
        Places
      </button>
      {/* The padding bridges the gap, so moving down from the tab keeps it open. */}
      <div
        className={`${open ? "visible" : "invisible"} fixed inset-x-4 top-16 bottom-20 pt-2 transition-[visibility] duration-150 md:absolute md:inset-auto md:left-0 md:w-68 ${byMouse ? "md:top-0 md:pt-0" : "md:top-full"}`}
      >
        <nav
          id="places"
          aria-label="Places"
          // The fade is on the glass itself: under a fading parent it loses its blur.
          className={`${open ? "opacity-100" : "-translate-y-1 opacity-0"} glass h-full overflow-y-auto px-3 py-4 transition-[opacity,transform] duration-150 ease-out md:h-auto md:max-h-[calc(100dvh-160px)] lg:max-h-[calc(100dvh-88px)]`}
        >
          {groups.map((group) => (
            <div key={group.title} className="mb-5 last:mb-0">
              <p className="m-0 mb-1 flex items-center gap-2 px-3 font-display text-[19px] text-ink">
                <Crest ring={group.ring} className="h-5 w-4" />
                {group.title}
              </p>
              <ul className="m-0 list-none p-0">
                {group.items.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      aria-current={item.id === here ? "location" : undefined}
                      onClick={() => onPick(item.id)}
                      className={`flex min-h-9 w-full cursor-pointer items-center rounded-full px-3 text-left text-[16px] leading-5 transition-colors duration-150 ease-out hover:text-accent ${item.id === here ? "bg-bg/70" : ""} text-ink`}
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
    </div>
  );
}

// Signs above the walls, drawn under the sidebar and the bar (z-10). Only your ring and the next one in are shown, so
// the inner rings don't pile up over the outer wall. Memoised: each drei
// <Html> is its own React root.
// A sign fades under the cursor to show its landmark, and still takes the click.
// A sign that would land on the scout moves up to sit above their head.
const point = new THREE.Vector3();
function clearOf(sim) {
  const toScreen = (camera, size, at) => {
    at.project(camera);
    return [((at.x + 1) * size.width) / 2, ((1 - at.y) * size.height) / 2];
  };
  return (sign, camera, size) => {
    const [x, y] = toScreen(camera, size, point.setFromMatrixPosition(sign.matrixWorld));
    const [px, py, pz] = sim.current.position;
    const [headX, head] = toScreen(camera, size, point.set(px, py + 1.4, pz));
    const [, feet] = toScreen(camera, size, point.set(px, py - 0.5, pz));
    return liftSign([x, y], headX, head, feet);
  };
}

// Signs name places in the scene, so they are printed notices, not glass;
// they step back while a card is open over them.
const Markers = memo(function Markers({ markers, ring, sim, onPick, dim }) {
  const place = useMemo(() => clearOf(sim), [sim]);
  const here = ring === "field" ? -1 : ring;
  return markers.map((m) => {
    const shown = m.ring === -1 ? here === -1 : m.ring === here || m.ring === here + 1;
    return (
      <Html key={m.id} position={m.at} center calculatePosition={place} zIndexRange={[5, 0]} style={{ display: shown ? "block" : "none" }}>
        <button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => onPick(m.id)}
          className={`${dim ? "opacity-40" : ""} group flex cursor-pointer flex-col items-center transition-opacity duration-200 ease-out`}
        >
          <span className="sign flex items-center gap-2 py-1.5 pr-4 pl-3 transition-opacity duration-200 ease-out group-hover:opacity-0">
            <Crest ring={m.ring} />
            <span className="font-title text-[19px] leading-6 font-medium whitespace-nowrap text-ink">{m.label}</span>
          </span>
          <span className="h-3 w-0.5 bg-label/70" />
        </button>
      </Html>
    );
  });
});

// Per frame: play the travel hops, then pose the character, its cables and
// gas, and the camera. The swing reads as: both cables shoot out to the
// anchor and go taut, the body drops into the dip leaning toward the anchor
// with gas puffing, the cables let go on the upswing and the body flies over
// the top, spread out, before the next pair fires or it lands in a crouch.
const UP = new THREE.Vector3(0, 1, 0);
const POSES = {
  stand: { arm: 0.05, spread: 0.17, elbow: 0.25, leg: 0, knee: 0.05, crouch: 0 },
  swing: { arm: 0.7, spread: 0.3, elbow: 0.9, leg: 1.1, knee: 1.5, crouch: 0 },
  fly: { arm: -0.5, spread: 0.6, elbow: 0.3, leg: -0.3, knee: 0.7, crouch: 0 },
  land: { arm: 0.35, spread: 0.35, elbow: 0.6, leg: 1, knee: 1.6, crouch: 0.3 },
};
const CABLE_SHOOT = 0.09; // seconds for a cable to reach its anchor
const RELEASE = 0.72; // fraction of a hop at which the cables let go

function Rig({ world, sim, still, onReady, onFail, onArrive, onRing }) {
  const parts = useRef({});
  const fill = useRef();
  const cables = [useRef(), useRef()];
  const gas = useMemo(() => makeGas(), []);
  const { camera } = useThree();
  const radii = useMemo(() => world.rings.map((r) => r.wallRadius), [world]);
  const t = useMemo(
    () => ({
      ready: false,
      prev: null,
      vel: new THREE.Vector3(),
      pose: { ...POSES.stand },
      land: 0,
      fov: 68,
      v: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()],
      q: new THREE.Quaternion(),
      m: new THREE.Matrix4(),
      camAt: null,
    }),
    []
  );

  useFrame((_, rawDt) => {
    try {
      const dt = Math.min(rawDt, 0.1);
      const s = sim.current;
      if (!still) tick(dt); // reduced motion holds the sky, wind and smoke still
      let hop = null;
      let f = 0;
      let age = 0;
      if (s.travel) {
        const tr = s.travel;
        tr.t += dt;
        while (tr.i < tr.hops.length && tr.t >= tr.hops[tr.i].duration) {
          tr.t -= tr.hops[tr.i].duration;
          tr.i++;
        }
        if (tr.i >= tr.hops.length) {
          onArrive(tr.id);
          t.land = 0.45;
        } else {
          hop = tr.hops[tr.i];
          age = tr.t;
          f = tr.t / hop.duration;
          s.position = hopPosition(hop, f);
          const dx = hop.to[0] - hop.from[0];
          const dz = hop.to[2] - hop.from[2];
          if (Math.hypot(dx, dz) > 1) {
            const want = Math.atan2(-dx, -dz);
            s.yaw += Math.atan2(Math.sin(want - s.yaw), Math.cos(want - s.yaw)) * Math.min(1, dt * 2.5);
          }
        }
      }

      if (s.settle !== null) {
        // Ease round to the view; with reduced motion, or on the first frame, cut.
        const k = still || !t.ready ? 1 : 1 - Math.exp(-dt * 2.2);
        s.yaw += Math.atan2(Math.sin(s.settle - s.yaw), Math.cos(s.settle - s.yaw)) * k;
        s.pitch += (-0.06 - s.pitch) * k;
        t.facing?.set(-Math.sin(s.yaw), 0, -Math.cos(s.yaw));
      }

      const p = s.position;
      const ring = ringOf(p, radii);
      if (ring !== s.ring) {
        s.ring = ring;
        onRing(ring);
      }

      // Velocity, smoothed, from how far the body moved this frame.
      const [here, toAnchor, fwd, side] = t.v;
      here.set(p[0], p[1], p[2]);
      if (t.prev && dt > 0) t.vel.lerp(toAnchor.subVectors(here, t.prev).divideScalar(dt), 0.35);
      if (!hop) t.vel.multiplyScalar(0.8);
      t.prev = (t.prev ?? new THREE.Vector3()).copy(here);
      const speed = t.vel.length();

      const attached = hop && !hop.drop && f < RELEASE;
      const flying = hop && !hop.drop && !attached;
      t.land = Math.max(0, t.land - dt);
      const target = attached ? POSES.swing : flying ? POSES.fly : hop?.drop || t.land > 0 ? POSES.land : POSES.stand;
      const k = 1 - Math.exp(-dt * 10);
      for (const key in t.pose) t.pose[key] += (target[key] - t.pose[key]) * k;

      // Body orientation: face the way you're going; lean toward the
      // anchor while hanging from it, pitch forward in free flight.
      const pr = parts.current;
      // Keep the last direction of travel at rest, so dragging the camera
      // round shows the character's front.
      if (!t.facing) t.facing = new THREE.Vector3(-Math.sin(s.yaw), 0, -Math.cos(s.yaw));
      if (t.vel.x * t.vel.x + t.vel.z * t.vel.z > 1) t.facing.set(t.vel.x, 0, t.vel.z).normalize();
      fwd.copy(t.facing);
      const up = toAnchor.copy(UP);
      if (attached) up.lerp(side.set(hop.anchor[0] - p[0], hop.anchor[1] - p[1], hop.anchor[2] - p[2]).normalize(), 0.55);
      else if (flying) up.addScaledVector(fwd, 0.7);
      up.normalize();
      fwd.addScaledVector(up, -fwd.dot(up)).normalize();
      const back = fwd.clone().negate();
      side.crossVectors(up, back);
      t.m.makeBasis(side, up, back);
      t.q.setFromRotationMatrix(t.m);
      pr.root.quaternion.slerp(t.q, 1 - Math.exp(-dt * 8));
      pr.root.position.set(p[0], p[1] + 0.45 - t.pose.crouch, p[2]);
      for (const [key, sign] of [["armL", -1], ["armR", 1]]) {
        pr[key].rotation.x = t.pose.arm;
        pr[key].rotation.z = sign * t.pose.spread;
      }
      pr.elbowL.rotation.x = pr.elbowR.rotation.x = t.pose.elbow;
      pr.kneeL.rotation.x = pr.kneeR.rotation.x = -t.pose.knee;
      for (const [key, sign] of [["legL", 1], ["legR", -1]]) {
        pr[key].rotation.x = t.pose.leg * (sign > 0 ? 1 : 0.8);
        pr[key].rotation.z = sign * -t.pose.spread * 0.3;
      }
      updateCape(pr.cape, speed, clock.value);

      // Two cables from the hip canisters to either side of the anchor,
      // shooting out over CABLE_SHOOT seconds, cut at release.
      pr.root.updateMatrixWorld();
      cables.forEach((ref, i) => {
        const cable = ref.current;
        cable.visible = Boolean(attached);
        if (!attached) return;
        const sideSign = i ? 1 : -1;
        const hip = here.set(sideSign * NOZZLE[0], NOZZLE[1], NOZZLE[2]).applyMatrix4(pr.root.matrixWorld);
        const lateral = side.set(hop.from[2] - hop.to[2], 0, hop.to[0] - hop.from[0]);
        if (lateral.lengthSq() > 0) lateral.normalize().multiplyScalar(1.4 * sideSign);
        const end = toAnchor.set(hop.anchor[0], hop.anchor[1], hop.anchor[2]).add(lateral);
        end.lerpVectors(hip, end, Math.min(1, age / CABLE_SHOOT));
        cable.position.addVectors(hip, end).multiplyScalar(0.5);
        cable.scale.set(1, Math.max(0.01, hip.distanceTo(end)), 1);
        cable.lookAt(end);
        cable.rotateX(Math.PI / 2);
      });

      // Gas: a stream while reeling in, a puff at release.
      if (attached && f > 0.04 && f < 0.5) gas.emit(pr.root, t.vel, 2);
      if (flying && f < RELEASE + 0.06) gas.emit(pr.root, t.vel, 4);
      gas.update(dt);

      // Chase camera: behind and above, lagging a little, wider when fast.
      const aim = aimOf(s.yaw, s.pitch);
      const want = fwd.set(
        p[0] - aim[0] * CAMERA_BACK,
        Math.max(p[1] - aim[1] * CAMERA_BACK + CAMERA_UP, 0.6),
        p[2] - aim[2] * CAMERA_BACK
      );
      if (!t.camAt) t.camAt = want.clone();
      else t.camAt.lerp(want, 1 - Math.exp(-dt * (hop ? 11 : 12)));
      t.camAt.y = Math.max(t.camAt.y, cameraFloor(t.camAt.toArray(), radii));
      camera.position.copy(t.camAt);
      fill.current.position.copy(t.camAt).lerp(here.set(p[0], p[1] + 1, p[2]), 0.5);
      camera.lookAt(p[0] + aim[0] * 6, p[1] + 1 + aim[1] * 6, p[2] + aim[2] * 6);
      t.fov += (fovFor(camera.aspect) + Math.min(speed, 50) * 0.24 - t.fov) * (1 - Math.exp(-dt * 4));
      camera.fov = t.fov;
      camera.updateProjectionMatrix();

      if (!t.ready) {
        t.ready = true;
        onReady();
      }
    } catch (error) {
      console.error(error);
      onFail();
    }
  });

  return (
    <>
      <Character parts={parts} />
      {/* A soft fill from the camera side, so a backlit body never goes black. */}
      <pointLight ref={fill} intensity={1.5} distance={14} decay={1.4} color="#ffe6cc" />
      {cables.map((ref, i) => (
        <mesh key={i} ref={ref} visible={false}>
          <cylinderGeometry args={[0.035, 0.035, 1, 6]} />
          <meshStandardMaterial color="#efe9dd" emissive="#8a8478" metalness={0.4} roughness={0.4} />
        </mesh>
      ))}
      <primitive object={gas.points} />
    </>
  );
}

// A pool of soft gas puffs, as one Points object.
function makeGas(count = 160) {
  const positions = new Float32Array(count * 3);
  const alpha = new Float32Array(count);
  const size = new Float32Array(count);
  const life = new Float32Array(count);
  const vel = new Float32Array(count * 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("aAlpha", new THREE.BufferAttribute(alpha, 1));
  geometry.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  const material = new THREE.ShaderMaterial({
    uniforms: { map: { value: puff() } },
    transparent: true,
    depthWrite: false,
    vertexShader: `#include <common>
      #include <logdepthbuf_pars_vertex>
      attribute float aAlpha; attribute float aSize; varying float vA;
      void main() { vA = aAlpha; vec4 mv = modelViewMatrix * vec4(position, 1.0);
      gl_PointSize = aSize * (520.0 / -mv.z); gl_Position = projectionMatrix * mv;
      #include <logdepthbuf_vertex>
      }`,
    fragmentShader: `#include <common>
      #include <logdepthbuf_pars_fragment>
      uniform sampler2D map; varying float vA;
      void main() {
      #include <logdepthbuf_fragment>
      float a = texture2D(map, gl_PointCoord).a * vA; if (a < 0.01) discard;
      gl_FragColor = vec4(0.96, 0.94, 0.91, a); }`,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  let next = 0;
  const at = new THREE.Vector3();
  return {
    points,
    emit(root, velocity, n) {
      for (let k = 0; k < n; k++) {
        const i = next;
        next = (next + 1) % count;
        at.set((k % 2 ? 1 : -1) * VENT[0], VENT[1], VENT[2]).applyMatrix4(root.matrixWorld);
        positions.set([at.x, at.y, at.z], i * 3);
        vel.set(
          [
            -velocity.x * 0.15 + (Math.random() - 0.5) * 1.6,
            -velocity.y * 0.15 + (Math.random() - 0.3) * 1.2,
            -velocity.z * 0.15 + (Math.random() - 0.5) * 1.6,
          ],
          i * 3
        );
        life[i] = 1;
      }
    },
    update(dt) {
      for (let i = 0; i < count; i++) {
        if (life[i] <= 0) {
          alpha[i] = 0;
          continue;
        }
        life[i] -= dt / 0.9;
        for (let j = 0; j < 3; j++) positions[i * 3 + j] += vel[i * 3 + j] * dt;
        alpha[i] = Math.max(0, life[i]) * 0.45;
        size[i] = 0.35 + (1 - life[i]) * 1.6;
      }
      geometry.attributes.position.needsUpdate = true;
      geometry.attributes.aAlpha.needsUpdate = true;
      geometry.attributes.aSize.needsUpdate = true;
    },
  };
}
