import { WALL, layoutWorld } from "../world/layout.js";
import { bands } from "../data/site";
import { slugify } from "./slug";

// The town as the world lays it out (about 10 ms), so the map's houses, woods
// and landmarks stand where they do in 3D.
export const world = layoutWorld(bands);

// A zoom that makes radius r fill most of the map's half-height (500 units).
// A landmark stop zooms to 1.9 times its wall's fit, no closer than the middle
// wall's, so the small inner ring still shows its neighbours.
const fit = (r) => 440 / r;

// Where the camera looks on each stop: a point (x, z), a zoom, and where on
// screen that point sits, as a fraction of the screen (fx across, fy down),
// so the stop's card has room beside it.
const OVERVIEW = { x: 0, z: 0, s: fit(320), fx: 0, fy: 0 };
const BESIDE = { fx: -0.22, fy: -0.3 };

/**
 * The expedition's stops, in scroll order, each an element id in the page:
 * the overview (the hero, which holds contact), then each landmark, outer wall
 * to centre. `ring` is -1 outside the walls. There is no stop for a
 * wall: its name is carved into it on the map, and the flight across it pulls
 * back to show it (useCamera).
 */
export const STOPS = [
  { id: "top", ring: -1, target: OVERVIEW },
  ...bands.flatMap((band, ring) =>
    band.entries
      .filter((entry) => entry.title)
      .map((entry) => {
        const slug = slugify(entry.title);
        const [x, , z] = world.landmarks.find((landmark) => landmark.slug === slug).position;
        return { id: slug, ring, slug, target: { x, z, s: Math.min(5.2, fit(WALL.radii[ring]) * 1.9), ...BESIDE } };
      })
  ),
];

export const STOP_IDS = STOPS.map((stop) => stop.id);
export const stopOf = (id) => STOPS.find((stop) => stop.id === id) ?? STOPS[0];
