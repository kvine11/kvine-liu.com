// The weather: a seeded run of dry and rain spells, eased into one value, `wet`
// (0 dry to 1 full rain), that every material, the sky and the rain read as a
// uniform. Pure and three-free, so it runs under node in tests.
import { mulberry32 } from "./layout.js";

export const wet = { value: 0 };

export const RAIN = { firstDry: [90, 210], dry: [120, 240], rain: [45, 90], fade: 8, share: 0.4 };
// A spell of rain shorter than this isn't worth starting: the sky stays dry longer instead.
const SHORTEST = 20;

export function weather(seed = 2714) {
  const rand = mulberry32(seed);
  return { rand, kind: "dry", left: between(rand, RAIN.firstDry), elapsed: 0, rained: 0, wet: 0 };
}

const between = (rand, [a, b]) => a + rand() * (b - a);

// Advance by dt seconds. `held` (an info card is open) freezes the schedule and
// clears the rain; `still` (reduced motion) means no rain at all.
export function step(s, dt, { held = false, still = false } = {}) {
  if (still) return { ...s, wet: 0 };
  let { kind, left, elapsed, rained } = s;
  if (!held) {
    elapsed += dt;
    if (kind === "rain") rained += Math.min(dt, Math.max(left, 0)); // only the part of dt the spell still had
    left -= dt;
    if (left <= 0) {
      if (kind === "rain") {
        kind = "dry";
        left = between(s.rand, RAIN.dry);
      } else {
        // Rain may last only as long as keeps it at or under its share of all time so far.
        const room = (RAIN.share * elapsed - rained) / (1 - RAIN.share);
        const want = between(s.rand, RAIN.rain);
        if (room >= SHORTEST) {
          kind = "rain";
          left = Math.min(want, room);
        } else left = 60;
      }
    }
  }
  const target = kind === "rain" && !held ? 1 : 0;
  const move = dt / RAIN.fade;
  const w = target > s.wet ? Math.min(target, s.wet + move) : Math.max(target, s.wet - move);
  return { ...s, kind, left, elapsed, rained, wet: w };
}
