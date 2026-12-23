import { describe, expect, it } from "vitest";
import { PHASES, STEP, daylight } from "../src/world/daylight";

describe("daylight", () => {
  it("runs day, dusk, night and dawn, one step each, then repeats", () => {
    expect(PHASES).toEqual(["day", "dusk", "night", "dawn"]);
    PHASES.forEach((name, i) => {
      const d = daylight(i * STEP);
      expect([d.from, d.f]).toEqual([name, 0]);
    });
    expect(daylight(4 * STEP).from).toBe("day");
  });

  it("fades between phases rather than cutting", () => {
    const mid = daylight(STEP * 0.5);
    expect([mid.from, mid.to]).toEqual(["day", "dusk"]);
    expect(mid.f).toBeCloseTo(0.5);
    const [a, b] = [daylight(STEP * 0.5 - 0.1), daylight(STEP * 0.5 + 0.1)];
    expect(Math.abs(a.zenith[2] - b.zenith[2])).toBeLessThan(0.01);
  });

  it("is dark with stars at night and bright without them by day", () => {
    const [day, night] = [daylight(0), daylight(2 * STEP)];
    expect(night.stars).toBe(1);
    expect(day.stars).toBe(0);
    expect(night.sunPower).toBeLessThan(day.sunPower);
    expect(night.elevation).toBeLessThan(0);
  });

  it("holds the day with reduced motion", () => {
    expect(daylight(2 * STEP, true).from).toBe("day");
    expect(daylight(2 * STEP, true).stars).toBe(0);
  });
});
