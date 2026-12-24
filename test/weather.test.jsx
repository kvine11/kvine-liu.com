// @vitest-environment node
import { describe, expect, it } from "vitest";
import { RAIN, step, weather } from "../src/world/weather";

const run = (seed, seconds, opts = {}, dt = 0.5) => {
  let s = weather(seed);
  const trace = [];
  for (let t = 0; t < seconds; t += dt) {
    s = step(s, dt, opts);
    trace.push(s);
  }
  return trace;
};

describe("weather", () => {
  it("is the same for the same seed", () => {
    expect(run(7, 600).map((s) => s.kind)).toEqual(run(7, 600).map((s) => s.kind));
  });

  it("starts dry for at least 90 s", () => {
    for (let seed = 1; seed <= 50; seed++) {
      const first = run(seed, 300).findIndex((s) => s.kind === "rain");
      expect(first * 0.5).toBeGreaterThanOrEqual(RAIN.firstDry[0]);
    }
  });

  it("never rains more than 40% of the time so far, and does rain", () => {
    for (let seed = 1; seed <= 50; seed++) {
      const trace = run(seed, 7200);
      for (const s of trace) expect(s.rained).toBeLessThanOrEqual(RAIN.share * s.elapsed + 1e-6);
      expect(trace.at(-1).rained).toBeGreaterThan(0);
    }
  }, 20000); // 50 two-hour runs: well over 5 s on a slow CI machine

  it("eases wet in and out over the fade", () => {
    const trace = run(3, 1200);
    const steps = trace.slice(1).map((s, i) => Math.abs(s.wet - trace[i].wet));
    expect(Math.max(...steps)).toBeLessThanOrEqual(0.5 / RAIN.fade + 1e-9);
    expect(Math.max(...trace.map((s) => s.wet))).toBe(1);
  });

  it("holds the schedule and clears the rain while a card is open", () => {
    let s = weather(3);
    while (s.kind !== "rain" || s.wet < 1) s = step(s, 0.5);
    const { left, elapsed } = s;
    for (let i = 0; i < 40; i++) s = step(s, 0.5, { held: true });
    expect(s.wet).toBe(0);
    expect(s.left).toBe(left);
    expect(s.elapsed).toBe(elapsed);
  });

  it("never rains with reduced motion", () => {
    expect(run(3, 3600, { still: true }).every((s) => s.wet === 0)).toBe(true);
  });
});
