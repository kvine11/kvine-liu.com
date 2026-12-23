// @vitest-environment node
import { describe, expect, it } from "vitest";
import { checkBundle } from "../scripts/bundle-size.mjs";

// The real build exercises the size and three.js checks in CI; this covers
// the case it can't show: the world entry going missing must fail, not pass.
describe("checkBundle", () => {
  it("fails when the manifest has no world entry", async () => {
    const result = await checkBundle("test/fixtures/bundle");
    expect(result.ok).toBe(false);
    expect(result.errors.join()).toMatch(/src\/world\/World\.jsx/);
  });
});
