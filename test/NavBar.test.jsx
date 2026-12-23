import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import NavBar from "../src/components/NavBar";

afterEach(cleanup);

describe("NavBar", () => {
  it("leads with the scout, a link home to the hero", () => {
    render(<NavBar />);
    const links = screen.getAllByRole("link");
    expect(links[0].getAttribute("aria-label")).toBe("Home: about Kevin");
    expect(links[0].getAttribute("href")).toBe("#top");
  });

  it("offers the world only where WebGL works", () => {
    const { rerender } = render(<NavBar />);
    expect(screen.queryByRole("button", { name: "Enter the world" })).toBeNull();
    rerender(<NavBar webgl onEnterWorld={() => {}} />);
    expect(screen.getByRole("button", { name: "Enter the world" })).toBeTruthy();
  });

  it("carries the music switch", () => {
    render(<NavBar />);
    expect(screen.getAllByRole("button", { name: "Music" })).toHaveLength(1);
  });
});
