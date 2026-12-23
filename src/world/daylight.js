// The time of day: day, dusk, night and dawn in turn, each easing into the next
// over STEP seconds. Pure and three-free (colours are [r, g, b] in 0–1), so it
// runs under node in tests. Sky.jsx turns a state into uniforms and lights.

export const STEP = 15;

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

// zenith → upper → mid → horizon is the dome's gradient from overhead down;
// glow is the wide light round the sun, belt the band on the side away from it.
const KEYS = [
  {
    name: "day",
    zenith: hex("#2f6aa8"), upper: hex("#5b93c6"), mid: hex("#9cc1dc"), horizon: hex("#e4e6d8"),
    glow: hex("#fff2d2"), belt: hex("#cfdbe3"), haze: hex("#b8cad8"), fog: 0.0007,
    sun: hex("#fff1d6"), sunPower: 3.2, sky: hex("#c6d6e6"), ground: hex("#8f8466"), skyPower: 2.0,
    cloudLit: hex("#ffffff"), cloudBody: hex("#e1e3e6"), cloudDark: hex("#8f9bab"),
    elevation: 42, stars: 0, mood: 0.1,
  },
  {
    name: "dusk",
    zenith: hex("#3b3f6e"), upper: hex("#7a5a86"), mid: hex("#d77d6a"), horizon: hex("#f6b765"),
    glow: hex("#ffc46e"), belt: hex("#8d6f9c"), haze: hex("#d9a27f"), fog: 0.001,
    sun: hex("#ffb066"), sunPower: 2.4, sky: hex("#b49ab3"), ground: hex("#7a5a48"), skyPower: 1.6,
    cloudLit: hex("#ffcf8c"), cloudBody: hex("#d98f83"), cloudDark: hex("#6c587a"),
    elevation: 4, stars: 0.15, mood: 0.85,
  },
  {
    name: "night",
    zenith: hex("#060b1d"), upper: hex("#0f1a36"), mid: hex("#1d2c4f"), horizon: hex("#33456b"),
    glow: hex("#3e5080"), belt: hex("#1a2747"), haze: hex("#27365a"), fog: 0.0011,
    sun: hex("#9fb4e6"), sunPower: 0.7, sky: hex("#5a6d99"), ground: hex("#252a3a"), skyPower: 0.9,
    cloudLit: hex("#6f7fa6"), cloudBody: hex("#3c4a6e"), cloudDark: hex("#1e2840"),
    elevation: -24, stars: 1, mood: 1,
  },
  {
    name: "dawn",
    zenith: hex("#304a7c"), upper: hex("#6c78a8"), mid: hex("#d6a2a6"), horizon: hex("#f7d2a0"),
    glow: hex("#ffd9a3"), belt: hex("#9aa0c0"), haze: hex("#d8c0ad"), fog: 0.001,
    sun: hex("#ffd2a0"), sunPower: 2.2, sky: hex("#b9b6c9"), ground: hex("#7c6a58"), skyPower: 1.5,
    cloudLit: hex("#ffe0c0"), cloudBody: hex("#dba9a8"), cloudDark: hex("#7a7596"),
    elevation: 8, stars: 0.2, mood: 0.6,
  },
];
export const PHASES = KEYS.map((k) => k.name);

const mix = (a, b, f) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * f) : a + (b - a) * f);

// The state at `seconds` into the cycle. `still` (reduced motion) holds the day.
export function daylight(seconds, still = false) {
  if (still) return { ...KEYS[0], from: "day", to: "day", f: 0 };
  const at = (((seconds / STEP) % KEYS.length) + KEYS.length) % KEYS.length;
  const i = Math.floor(at);
  const [a, b] = [KEYS[i], KEYS[(i + 1) % KEYS.length]];
  const t = at - i;
  const f = t * t * (3 - 2 * t); // eased, so no phase changes speed abruptly
  const out = { from: a.name, to: b.name, f };
  for (const key of Object.keys(a)) if (key !== "name") out[key] = mix(a[key], b[key], f);
  return out;
}
