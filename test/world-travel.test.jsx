// @vitest-environment node
import { describe, expect, it } from "vitest";
import { bands } from "../src/data/site";
import { layoutWorld } from "../src/world/layout";
import { hopPosition, padOf, planTravel, stepStop } from "../src/world/travel";
import { solidTown } from "./fixtures/solid";

const world = layoutWorld(bands);
const ids = ["board", ...world.landmarks.map((l) => l.slug)];

describe("planTravel", () => {
  it.each(ids)("reaches %s from the start, ending on its pad, within 10 s", (id) => {
    const { hops } = planTravel(world, world.start.position, id);
    const pad = id === "board" ? world.board.pad : world.landmarks.find((l) => l.slug === id).pad;
    const end = hops.at(-1).to;
    expect(Math.abs(end[0] - pad.center[0])).toBeLessThan(pad.halfSize);
    expect(Math.abs(end[2] - pad.center[2])).toBeLessThan(pad.halfSize);
    expect(end[1]).toBeCloseTo(pad.top + 0.5);
    expect(hops.reduce((t, h) => t + h.duration, 0)).toBeLessThan(10);
  });

  it("reaches every place from every other place, within 10 s", () => {
    for (const from of ids)
      for (const to of ids) {
        if (from === to) continue;
        const pad = padOf(world, from);
        const { hops } = planTravel(world, [pad.center[0], pad.top + 0.5, pad.center[2]], to);
        const end = hops.at(-1).to;
        const goal = padOf(world, to);
        expect(Math.abs(end[0] - goal.center[0])).toBeLessThan(goal.halfSize);
        expect(Math.abs(end[2] - goal.center[2])).toBeLessThan(goal.halfSize);
        expect(hops.reduce((t, h) => t + h.duration, 0)).toBeLessThan(10);
      }
    // Every route is a lot of planning: over 5 s on a slow CI machine.
  }, 30_000);

  it("chains hops end to start", () => {
    const { hops } = planTravel(world, world.start.position, world.landmarks.at(-1).slug);
    for (let i = 1; i < hops.length; i++) expect(hops[i].from).toEqual(hops[i - 1].to);
  });

  it("returns no hops for an unknown target", () => {
    expect(planTravel(world, world.start.position, "nope").hops).toEqual([]);
  });
});

describe("hopPosition", () => {
  const h = { from: [0, 20, 0], to: [40, 20, 0], drop: false, sag: 5, rise: 2 };
  it("starts and ends at the hop's ends", () => {
    expect(hopPosition(h, 0)).toEqual([0, 20, 0]);
    hopPosition(h, 1).forEach((v, i) => expect(v).toBeCloseTo(h.to[i]));
  });
  it("dips under the start, then rises over the end before landing", () => {
    const ys = Array.from({ length: 41 }, (_, i) => hopPosition(h, i / 40)[1]);
    const low = ys.indexOf(Math.min(...ys));
    const high = ys.indexOf(Math.max(...ys));
    expect(ys[low]).toBeLessThan(20 - 3);
    expect(ys[high]).toBeGreaterThan(20);
    expect(low).toBeLessThan(high);
  });
  it("is fastest at the bottom of the swing", () => {
    const step = (t) => Math.hypot(...hopPosition(h, t + 0.01).map((v, i) => v - hopPosition(h, t)[i]));
    expect(step(0.45)).toBeGreaterThan(step(0.02) * 2);
  });
  it("drops straight down", () => {
    const p = hopPosition({ from: [0, 10, 0], to: [0, 0, 0], drop: true }, 0.5);
    expect([p[0], p[2]]).toEqual([0, 0]);
    expect(p[1]).toBeGreaterThan(0);
    expect(p[1]).toBeLessThan(10);
  });
});

// Every trip a visitor can pick, from the start field and between all places.
const trips = [null, ...ids].flatMap((from) =>
  ids
    .filter((to) => to !== from)
    .map((to) => {
      const pad = from && padOf(world, from);
      const start = from ? [pad.center[0], pad.top + 0.5, pad.center[2]] : world.start.position;
      return { name: `${from ?? "start"} to ${to}`, hops: planTravel(world, start, to).hops };
    })
);

describe("swings", () => {
  // Against the models as drawn, not the planner's own footprints.
  it("never put any part of the scout through anything", { timeout: 30000 }, async () => {
    const { touches } = await solidTown(world);
    expect(touches([world.rings[0].wallRadius + 3, 40, 0])).toBe("wall"); // the check does bite
    const hits = [];
    for (const { name, hops } of trips)
      for (const h of hops)
        for (let i = 0; i <= 80; i++) {
          const what = touches(hopPosition(h, i / 80));
          if (what) hits.push(`${name}: ${what}`);
        }
    expect([...new Set(hits)]).toEqual([]);
  });

  it("always find a clean way, mostly dip, and hook a real anchor", () => {
    const swings = trips.flatMap((t) => t.hops).filter((h) => !h.drop);
    expect(swings.every((h) => h.clear)).toBe(true);
    expect(swings.filter((h) => h.sag > 2).length / swings.length).toBeGreaterThan(0.7);
    const air = swings.filter((h) => !world.anchors.some((a) => a.position === h.anchor));
    expect(air.length / swings.length).toBeLessThan(0.1);
  });
});

describe("stepStop", () => {
  it("steps forward and back through the board and the landmarks, wrapping", () => {
    expect(stepStop(null, world, 1)).toBe("board");
    expect(stepStop(null, world, -1)).toBe(world.landmarks.at(-1).slug);
    expect(stepStop("board", world, 1)).toBe(world.landmarks[0].slug);
    expect(stepStop("board", world, -1)).toBe(world.landmarks.at(-1).slug);
    expect(stepStop(world.landmarks.at(-1).slug, world, 1)).toBe("board");
  });
});
