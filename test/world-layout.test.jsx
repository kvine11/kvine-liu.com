// @vitest-environment node
import { describe, expect, it } from "vitest";
import { bands } from "../src/data/site";
import { slugify } from "../src/lib/slug";
import { WALL, cameraFloor, fovFor, layoutWorld, liftSign, polar, radiusOf, ringOf, roofAt } from "../src/world/layout";

const world = layoutWorld(bands);
const titled = (band) => band.entries.filter((e) => e.title);

describe("the woods", () => {
  it("leaves the view from the start to the gate open, and stays outside the walls", () => {
    expect(world.woods).not.toHaveLength(0);
    for (const { position: [x, , z] } of world.woods) {
      expect(Math.hypot(x, z)).toBeGreaterThan(WALL.radii[0] + 10);
      if (x > WALL.radii[0] && x < world.start.position[0]) expect(Math.abs(z)).toBeGreaterThan(20);
    }
  });
});

describe("the farms", () => {
  const far = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
  it("stand outside the walls, off the road to the gate and clear of the start", () => {
    expect(world.farms.length).toBeGreaterThan(8);
    for (const { position, buildings } of world.farms) {
      expect(radiusOf(position)).toBeGreaterThan(WALL.radii[0] + 40);
      expect(far(position, world.start.position)).toBeGreaterThan(60);
      expect(buildings.length).toBeGreaterThanOrEqual(2);
    }
  });
  it("keep the woods out of their yards", () => {
    for (const f of world.farms) for (const t of world.woods) expect(far(f.position, t.position)).toBeGreaterThan(f.yard);
  });
});

describe("cameraFloor", () => {
  it("keeps the camera above a wall and its walk, and lets it down in the streets", () => {
    for (const R of WALL.radii)
      for (const r of [R - 6, R, R + 4]) expect(cameraFloor([r, 0, 0])).toBeGreaterThan(WALL.height + 2);
    expect(cameraFloor([210, 0, 0])).toBeLessThan(1);
    expect(cameraFloor(world.start.position)).toBeLessThan(1);
  });
});

describe("layoutWorld", () => {
  it("is the same world every time for the same seed", () => {
    expect(JSON.stringify(layoutWorld(bands))).toBe(JSON.stringify(world));
  });

  it("places one landmark per titled entry, in the ring of its band", () => {
    const expected = bands.flatMap((band, ring) => titled(band).map((e) => ({ slug: slugify(e.title), ring })));
    expect(world.landmarks.map(({ slug, ring }) => ({ slug, ring }))).toEqual(expected);
  });

  it("turns each landing along its ring, sun behind, and in toward the keep at the centre", () => {
    for (const { view, angle, ring } of world.landmarks) {
      const ahead = [-Math.sin(view), -Math.cos(view)];
      const inward = ahead[0] * -Math.cos(angle) + ahead[1] * Math.sin(angle);
      if (ring === world.rings.length - 1) expect(inward).toBeGreaterThan(0.7);
      else {
        expect(Math.abs(inward)).toBeLessThan(1e-9);
        expect(ahead[0] * 0.36 + ahead[1] * -0.93).toBeLessThan(0.01); // away from the sun
      }
    }
  });

  it("puts every landmark inside its own ring", () => {
    for (const l of world.landmarks) expect(ringOf(l.position)).toBe(l.ring);
  });

  it("keeps the start and the board outside the outer wall", () => {
    expect(ringOf(world.start.position)).toBe("field");
    expect(ringOf(world.board.position)).toBe("field");
  });

  it("never overlaps two landmark pads", () => {
    const ls = world.landmarks;
    for (let i = 0; i < ls.length; i++)
      for (let j = i + 1; j < ls.length; j++) {
        const [a, b] = [ls[i].pad, ls[j].pad];
        const apart =
          Math.abs(a.center[0] - b.center[0]) > a.halfSize + b.halfSize ||
          Math.abs(a.center[2] - b.center[2]) > a.halfSize + b.halfSize;
        expect(apart).toBe(true);
      }
  });

  it("gives every landmark a grapple anchor above its pad", () => {
    for (const l of world.landmarks) {
      const anchor = world.anchors.find((a) => a.id === l.anchorId);
      expect(anchor.position[1]).toBeGreaterThan(l.pad.top);
    }
  });
});

describe("ringOf", () => {
  it("names the field, each ring and the wall bodies", () => {
    expect(ringOf(polar(WALL.radii[0] + 20, 0))).toBe("field");
    expect(ringOf(polar(WALL.radii[1] + 20, 1))).toBe(0);
    expect(ringOf(polar(WALL.radii[2] + 20, 2))).toBe(1);
    expect(ringOf(polar(10, 3))).toBe(2);
    expect(radiusOf(polar(WALL.radii[0], 0.5))).toBeCloseTo(WALL.radii[0]);
  });
});

describe("roofAt", () => {
  it("knows walls, buildings and open ground", () => {
    expect(roofAt(world, WALL.radii[0], 0)).toBeGreaterThan(WALL.height);
    const house = world.houses.find((h) => h.kind === "house");
    expect(roofAt(world, house.position[0], house.position[2])).toBeGreaterThan(house.size[1]);
    expect(roofAt(world, world.start.position[0], world.start.position[2])).toBe(0);
  });
});

describe("liftSign", () => {
  it("moves a sign off the scout and leaves the others alone", () => {
    const [headX, head, feet] = [640, 410, 580];
    expect(liftSign([640, 430], headX, head, feet)).toEqual([640, 370]);
    expect(liftSign([900, 430], headX, head, feet)).toEqual([900, 430]); // beside
    expect(liftSign([640, 200], headX, head, feet)).toEqual([640, 200]); // above
    expect(liftSign([640, 700], headX, head, feet)).toEqual([640, 700]); // below
  });
});

describe("fovFor", () => {
  it("widens for a phone, stays put on a desktop, and never goes fisheye", () => {
    expect(fovFor(16 / 9)).toBe(68);
    const phone = fovFor(390 / 800);
    expect(Math.tan((phone * Math.PI) / 360) * (390 / 800) * 11).toBeGreaterThan(5.4);
    expect(fovFor(0.2)).toBe(95);
  });
});
