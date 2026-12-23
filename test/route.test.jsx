import { describe, expect, it, vi } from "vitest";

vi.mock("../src/data/site", async () => import("./fixtures/bands.js"));

import { STOPS, stopOf, world } from "../src/lib/route";
import { pose, progress } from "../src/lib/useCamera";

describe("the expedition's stops", () => {
  it("runs overview, then each wall's arrival and landmarks outer to centre, then contact", () => {
    expect(STOPS.map((stop) => stop.id)).toEqual([
      "top",
      "experience-arrival",
      "job",
      "projects-arrival",
      "first",
      "second",
      "orgs-arrival",
      "club",
      "contact",
    ]);
  });

  it("aims each landmark stop at its landmark, closer than its wall's arrival", () => {
    const first = stopOf("first");
    const landmark = world.landmarks.find((l) => l.slug === "first");
    expect([first.target.x, first.target.z]).toEqual([landmark.position[0], landmark.position[2]]);
    expect(first.target.s).toBeGreaterThan(stopOf("projects-arrival").target.s);
    expect(stopOf("orgs-arrival").target.s).toBeGreaterThan(stopOf("experience-arrival").target.s);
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

  it("flies to the next stop as it nears the reading line, zooming evenly in log space", () => {
    // Halfway through the 900px of travel before stop 1 reaches the line (100px).
    const p = along(2000 - 100 - 450);
    expect(p).toBeCloseTo(0.5);
    const cam = pose(stops, p);
    expect(cam.e).toBeCloseTo(0.5);
    expect(cam.s).toBeCloseTo(Math.sqrt(stops[0].target.s * stops[1].target.s));
    expect(along(2000 - 100)).toBe(1);
  });

  it("stays on the last stop past the end", () => {
    expect(along(9000)).toBe(2);
    expect(pose(stops, 2).i).toBe(2);
  });

  it("cuts from stop to stop with reduced motion", () => {
    expect(along(2000 - 100 - 550, true)).toBe(0);
  });
});
