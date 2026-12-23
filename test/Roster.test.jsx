import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";

vi.mock("../src/data/site", async () => import("./fixtures/bands.js"));

import Roster from "../src/components/Roster";

afterEach(cleanup);

describe("Roster", () => {
  it("links every titled entry to its slug, numbered as the descent numbers it", () => {
    render(<Roster />);
    const nav = screen.getByRole("navigation", { name: "All entries" });
    const links = within(nav).getAllByRole("link");
    // The open slot in Projects is skipped.
    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      "#job",
      "#first",
      "#second",
      "#club",
    ]);
    expect(within(links[2]).getByText("02")).toBeTruthy();
    expect(within(links[3]).getByText("01")).toBeTruthy();
  });

  it("shows a year only where the entry has one", () => {
    render(<Roster />);
    expect(
      within(screen.getByRole("link", { name: /First/ })).getByText("2026")
    ).toBeTruthy();
    expect(screen.getByRole("link", { name: /Club/ }).textContent).toBe(
      "01Club"
    );
  });

  it("moves focus to the entry it links to", () => {
    render(
      <>
        <Roster />
        <div id="second" tabIndex={-1} />
      </>
    );
    fireEvent.click(screen.getByRole("link", { name: /Second/ }));
    expect(document.activeElement.id).toBe("second");
  });
});
