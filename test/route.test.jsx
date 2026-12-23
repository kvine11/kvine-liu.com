import { describe, expect, it, vi } from "vitest";

vi.mock("../src/data/site", async () => import("./fixtures/bands.js"));

import { STOPS, stopOf, world } from "../src/lib/route";
import { HUMP, fly, pose, progress } from "../src/lib/useCamera";

describe("the expedition's stops", () => {
  it("runs overview, then the landmarks outer wall to centre: no stop per wall", () => {
    expect(STOPS.map((stop) => stop.id)).toEqual(["top", "job", "first", "second", "club"]);
  });

  it("aims each landmark stop at its landmark, closer for inner walls", () => {
    const first = stopOf("first");
    const landmark = world.landmarks.find((l) => l.slug === "first");
    expect([first.target.x, first.target.z]).toEqual([landmark.position[0], landmark.position[2]]);
    expect(stopOf("club").target.s).toBeGreaterThan(stopOf("job").target.s);
  });

  it("falls back to the overview for an unknown id", () => {
    expect(stopOf("nowhere").id).toBe("top");
  });
});

describe("the camera", () => {
  const tops = [0, 2000, 4000];
  const stops = STOPS.slice(0, 3);
  const along = (scrollY, reduce = false) => progress(tops, scrollY, 1000, reduce);

  it("rests on a stop until the next comes within the travel distance", () => {
    expect(along(0)).toBe(0);
    expect(pose(stops, 0)).toMatchObject({ i: 0, e: 0, s: stops[0].target.s });
  });

  it("flies to the next stop as it nears the reading line, pulling back mid-flight", () => {
    // Halfway through the 900px of travel before stop 1 reaches the line (100px).
    const p = along(2000 - 100 - 450);
    expect(p).toBeCloseTo(0.5);
    const cam = pose(stops, p);
    expect(cam.e).toBeCloseTo(0.5);
    // The overview is outside the walls and job is inside one: a crossing.
    expect(cam.s).toBeCloseTo(Math.sqrt(stops[0].target.s * stops[1].target.s) * (1 - HUMP.across));
    expect(along(2000 - 100)).toBe(1);
  });

  it("pulls back less between neighbours in the same wall", () => {
    const pair = [stopOf("first"), stopOf("second")];
    expect(pose(pair, 0.5).s).toBeCloseTo(Math.sqrt(pair[0].target.s * pair[1].target.s) * (1 - HUMP.near));
  });

  it("stays on the last stop past the end", () => {
    expect(along(9000)).toBe(2);
    expect(pose(stops, 2).i).toBe(2);
  });

  it("flies a click straight there, pulling back only to keep both places in view", () => {
    const at = (x, s) => ({ x, z: 0, s, fx: 0, fy: 0 });
    const [near, far] = [fly(at(0, 4), at(50, 4), 0.5), fly(at(0, 4), at(250, 4), 0.5)];
    expect(near.s).toBeCloseTo(4);
    expect(far.s).toBeCloseTo(2);
    expect(far.x).toBeCloseTo(125);
    expect(fly(at(0, 1), at(250, 4), 1)).toMatchObject({ x: 250, s: 4 });
  });

  it("cuts from stop to stop with reduced motion", () => {
    expect(along(2000 - 100 - 550, true)).toBe(0);
  });
});
