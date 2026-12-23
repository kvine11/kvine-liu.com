import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, within } from "@testing-library/react";

// Fixture bands, so the test pins the numbering rule rather than today's copy.
vi.mock("../src/data/site", () => ({
  bands: [
    {
      id: "experience",
      name: "Experience",
      entries: [{ title: "Job", year: "2025" }],
    },
    {
      id: "projects",
      name: "Projects",
      entries: [
        { title: "First", year: "2026", description: "a", tags: [] },
        { title: "Second", year: "2025", description: "b", tags: [] },
        {},
      ],
    },
    {
      id: "orgs",
      name: "Organizations",
      now: false,
      entries: [{ title: "Club", description: "c" }],
    },
  ],
}));

import Walls from "../src/components/Walls";

afterEach(cleanup);

describe("Walls", () => {
  it("gives every band its own anchored section with a real heading", () => {
    const { container } = render(<Walls />);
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
    const { container } = render(<Walls />);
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
    const { container } = render(<Walls />);
    expect(within(container.querySelector("#first")).getByRole("heading", { name: "First" })).toBeTruthy();
    expect(container.querySelector("#club")).not.toBeNull();
    expect(container.querySelectorAll("[data-slug]")).toHaveLength(4);
  });
});
