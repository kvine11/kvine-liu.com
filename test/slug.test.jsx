// @vitest-environment node
import { describe, expect, it } from "vitest";
import { slugify } from "../src/lib/slug";

describe("slugify", () => {
  it("lowercases, spells out &, and dashes everything else", () => {
    expect(slugify("Global Research & Consulting")).toBe("global-research-and-consulting");
    expect(slugify("UCLA DevX")).toBe("ucla-devx");
    expect(slugify("  FRC Programming!  ")).toBe("frc-programming");
  });
});
