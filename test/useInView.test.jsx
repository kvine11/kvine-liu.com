import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render } from "@testing-library/react";
import { useInView } from "../src/lib/useInView";

const IDS = ["a", "b", "c"];

function Probe() {
  const active = useInView(IDS);
  return (
    <>
      {IDS.map((id) => (
        <div key={id} id={id} />
      ))}
      <output>{active}</output>
    </>
  );
}

// A stand-in observer the test fires by hand.
let observer;
class StubObserver {
  constructor(callback) {
    this.callback = callback;
    this.disconnect = vi.fn();
    observer = this;
  }
  observe() {}
  fire(changes) {
    act(() =>
      this.callback(
        changes.map(([id, isIntersecting]) => ({
          target: document.getElementById(id),
          isIntersecting,
        }))
      )
    );
  }
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("useInView", () => {
  it("returns the first id without IntersectionObserver", () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    const { container } = render(<Probe />);
    expect(container.querySelector("output").textContent).toBe("a");
  });

  it("follows the crossing id and keeps it when nothing crosses", () => {
    vi.stubGlobal("IntersectionObserver", StubObserver);
    const { container } = render(<Probe />);
    const out = () => container.querySelector("output").textContent;
    observer.fire([["b", true]]);
    expect(out()).toBe("b");
    observer.fire([["b", false]]);
    expect(out()).toBe("b");
  });

  it("picks the first in order when two cross at once", () => {
    vi.stubGlobal("IntersectionObserver", StubObserver);
    const { container } = render(<Probe />);
    observer.fire([
      ["c", true],
      ["b", true],
    ]);
    expect(container.querySelector("output").textContent).toBe("b");
  });

  it("disconnects on unmount", () => {
    vi.stubGlobal("IntersectionObserver", StubObserver);
    const { unmount } = render(<Probe />);
    unmount();
    expect(observer.disconnect).toHaveBeenCalled();
  });
});
