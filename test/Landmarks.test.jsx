import { describe, expect, it } from "vitest";
import { bands } from "../src/data/site";
import { slugify } from "../src/lib/slug";
import { ICONS } from "../src/components/Landmarks";

describe("the map's landmarks", () => {
  it("gives every titled entry its own emblem", () => {
    const slugs = bands.flatMap((band) => band.entries.filter((e) => e.title).map((e) => slugify(e.title)));
    expect(slugs.filter((slug) => !ICONS[slug])).toEqual([]);
  });
});
