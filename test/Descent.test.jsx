import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, within } from "@testing-library/react";

// Fixture bands (test/fixtures/bands.js), so the test pins rules, not copy.
// The world's themes read the real entries; the fixture has none of them.
vi.mock("../src/world/themes", () => ({ THEMES: {} }));
vi.mock("../src/data/site", async () => import("./fixtures/bands.js"));

import Descent from "../src/components/Descent";

afterEach(cleanup);

describe("Descent", () => {
  it("gives every band its own anchored section with a real heading", () => {
    const { container } = render(<Descent />);
    for (const [id, name] of [
      ["experience", "Experience"],
      ["projects", "Projects"],
      ["orgs", "Organizations"],
    ]) {
      const wall = within(container.querySelector(`#${id}`));
      expect(wall.getByRole("heading", { level: 2, name })).toBeTruthy();
    }
  });

  it("numbers entries by position, restarts in each wall, and holds open slots", () => {
    const { container } = render(<Descent />);
    const experience = within(container.querySelector("#experience"));
    const work = within(container.querySelector("#projects"));
    const orgs = within(container.querySelector("#orgs"));

    expect(experience.getByText("01")).toBeTruthy();
    expect(experience.queryByText("02")).toBeNull();

    expect(work.getByText("01")).toBeTruthy();
    expect(work.getByText("02")).toBeTruthy();
    // An entry with no title is an open slot, still numbered by position.
    expect(work.getByText("03")).toBeTruthy();
    expect(work.getByText("Coming soon")).toBeTruthy();

    expect(orgs.getByText("01")).toBeTruthy();
  });

  it("anchors each titled entry at its slug, and open slots at nothing", () => {
    const { container } = render(<Descent />);
    expect(
      within(container.querySelector("#first")).getByRole("heading", {
        name: "First",
      })
    ).toBeTruthy();
    expect(container.querySelector("#club")).not.toBeNull();
    expect(container.querySelectorAll("[data-slug]")).toHaveLength(4);
  });

  it("heads each wall with its name alone, no depth label", () => {
    const { container } = render(<Descent />);
    const header = container.querySelector("#experience-arrival header");
    expect(header.textContent).toBe("Experience");
  });

  it("lists an entry's skills under a Skills heading, and none without tags", () => {
    const { container } = render(<Descent />);
    const first = within(container.querySelector("#first"));
    expect(first.getByRole("heading", { name: "Skills" })).toBeTruthy();
    expect(first.getAllByRole("listitem").map((li) => li.textContent)).toEqual(["X", "Y"]);
    expect(
      within(container.querySelector("#second")).queryByText("Skills")
    ).toBeNull();
  });

  it("gives every wall an arrival stop and every entry its own stop", () => {
    const { container } = render(<Descent />);
    for (const id of ["experience-arrival", "projects-arrival", "orgs-arrival"]) {
      expect(container.querySelector(`#${id} [data-card] h2`)).not.toBeNull();
    }
    for (const slug of ["job", "first", "second", "club"]) {
      expect(container.querySelector(`#${slug} > [data-card] h3`).textContent).toMatch(/\w/);
    }
  });
});
