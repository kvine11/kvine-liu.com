// @vitest-environment node
import { describe, expect, it } from "vitest";
import { resolveView } from "../src/lib/view";

const base = {
  slugs: ["bruinplan", "ucla-devx"],
  sections: ["experience", "projects", "orgs", "contact"],
};
const capable = { ...base, webgl: true, reducedMotion: false };
const reduced = { ...base, webgl: true, reducedMotion: true };
const noGL = { ...base, webgl: false, reducedMotion: false };
const at = (env, search, hash = "") => resolveView({ ...env, search, hash });
const list = (scrollTo = null) => ({ view: "list", scrollTo, target: null });
const world = (target = null) => ({ view: "world", scrollTo: null, target });

// One case per row of the PRD §7.3 table, in each of its three columns.
describe("resolveView", () => {
  it("/ opens the world wherever WebGL works, reduced motion included", () => {
    expect(at(capable, "")).toEqual(world());
    expect(at(reduced, "")).toEqual(world());
    expect(at(noGL, "")).toEqual(list());
  });

  it("?list always opens the list, and wins over ?world", () => {
    for (const env of [capable, reduced, noGL]) {
      expect(at(env, "?list")).toEqual(list());
      expect(at(env, "?list", "#bruinplan")).toEqual(list("bruinplan"));
      expect(at(env, "?list&world", "#orgs")).toEqual(list("orgs"));
    }
  });

  it("a bare hash opens the list at a known section or entry, else the top", () => {
    for (const env of [capable, reduced, noGL]) {
      expect(at(env, "", "#contact")).toEqual(list("contact"));
      expect(at(env, "", "#ucla-devx")).toEqual(list("ucla-devx"));
      expect(at(env, "", "#nope")).toEqual(list());
      expect(at(env, "", "#start")).toEqual(list());
    }
  });

  it("?world is honoured with reduced motion but not without WebGL", () => {
    expect(at(capable, "?world")).toEqual(world());
    expect(at(reduced, "?world")).toEqual(world());
    expect(at(noGL, "?world")).toEqual(list());
  });

  it("?world#slug targets that landmark; other hashes open the world at the start", () => {
    expect(at(capable, "?world", "#bruinplan")).toEqual(world("bruinplan"));
    expect(at(reduced, "?world", "#bruinplan")).toEqual(world("bruinplan"));
    expect(at(noGL, "?world", "#bruinplan")).toEqual(list("bruinplan"));
    expect(at(capable, "?world", "#orgs")).toEqual(world());
    expect(at(capable, "?world", "#nope")).toEqual(world());
    expect(at(noGL, "?world", "#orgs")).toEqual(list("orgs"));
  });

  it("treats a malformed hash as unknown instead of throwing", () => {
    expect(at(capable, "", "#%E0%A4%A")).toEqual(list());
  });
});
