import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useCamera } from "../src/lib/useCamera";

const at = (x) => ({ x, z: 0, s: 1, fx: 0, fy: 0 });
const STOPS = ["one", "two", "three", "four"].map((id, i) => ({ id, ring: 0, target: at(i * 100) }));
const TOPS = { one: 0, two: 2000, three: 4000, four: 6000 };
const apply = vi.fn();

function Page() {
  useCamera(STOPS, apply);
  return (
    <>
      <a href="#four">go</a>
      {STOPS.map(({ id }) => (
        <div key={id} id={id} tabIndex={-1}>
          <div data-card />
        </div>
      ))}
    </>
  );
}

// jsdom has no layout: give each stop a place, and let a jump move the page.
beforeEach(() => {
  // A flight runs on a simulated clock, so a slow machine can't time it out.
  vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
  window.scrollY = 0;
  history.replaceState(null, "", "/?list");
  vi.spyOn(Element.prototype, "getClientRects").mockReturnValue([{}]);
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function () {
    return { top: (TOPS[this.id] ?? 0) - window.scrollY };
  });
  Element.prototype.scrollIntoView = vi.fn(function () {
    window.scrollY = TOPS[this.id];
  });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  delete Element.prototype.scrollIntoView;
});

const opacity = (id) => Number(document.querySelector(`#${id} [data-card]`).style.opacity);

describe("a click on a link to a stop", () => {
  it("flies straight there without lighting the stops between, and Back flies home", () => {
    render(<Page />);
    const between = [];
    apply.mockImplementation(() => between.push(opacity("two"), opacity("three")));
    fireEvent.click(screen.getByText("go"));
    expect(window.location.search + window.location.hash).toBe("?list#four");
    expect(document.activeElement.id).toBe("four");
    vi.advanceTimersByTime(3000);
    expect(opacity("four")).toBe(1);
    expect(Math.max(...between)).toBe(0);
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledOnce();

    history.replaceState(null, "", "/?list");
    fireEvent.popState(window);
    vi.advanceTimersByTime(3000);
    expect(opacity("one")).toBe(1);
    expect(window.scrollY).toBe(0);
  });

  it("leaves a click meant for a new tab to the browser", () => {
    render(<Page />);
    fireEvent.click(screen.getByText("go"), { metaKey: true });
    expect(window.location.hash).toBe("");
  });
});
