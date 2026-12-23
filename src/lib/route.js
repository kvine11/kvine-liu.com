import { WALL, layoutWorld } from "../world/layout.js";
import { bands } from "../data/site";
import { slugify } from "./slug";

// The town as the world lays it out (about 10 ms), so the map's houses, woods
// and landmarks stand where they do in 3D.
export const world = layoutWorld(bands);

// A zoom that makes radius r fill most of the map's half-height (500 units).
const fit = (r) => 440 / r;

// Where the camera looks on each stop: a point (x, z), a zoom, and where on
// screen that point sits, as a fraction of the screen (fx across, fy down),
// so the stop's card has room beside it.
const OVERVIEW = { x: 0, z: 0, s: fit(320), fx: 0, fy: 0 };
const BESIDE = { fx: -0.22, fy: -0.2 };

/**
 * The expedition's stops, in scroll order, each an element id in the page:
 * the overview (the hero), then per wall its arrival and its landmarks, outer
 * to centre, then out again for contact. `ring` is -1 outside the walls.
 */
export const STOPS = [
  { id: "top", ring: -1, target: OVERVIEW },
  ...bands.flatMap((band, ring) => [
    { id: `${band.id}-arrival`, ring, target: { x: 0, z: 0, s: fit(WALL.radii[ring] + 20), fx: 0, fy: 0 } },
    ...band.entries
      .filter((entry) => entry.title)
      .map((entry) => {
        const slug = slugify(entry.title);
        const [x, , z] = world.landmarks.find((landmark) => landmark.slug === slug).position;
        return { id: slug, ring, slug, target: { x, z, s: Math.min(11, fit(WALL.radii[ring]) * 1.9), ...BESIDE } };
      }),
  ]),
  { id: "contact", ring: -1, target: { ...OVERVIEW, s: fit(470) } },
];

export const STOP_IDS = STOPS.map((stop) => stop.id);
export const stopOf = (id) => STOPS.find((stop) => stop.id === id) ?? STOPS[0];
