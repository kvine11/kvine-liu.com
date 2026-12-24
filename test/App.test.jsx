import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import App, { reveal } from "../src/App";
import { bands, navLinks } from "../src/data/site";
import { slugify } from "../src/lib/slug";

// The real world chunk needs WebGL; a stand-in exposes the callbacks the
// gate wires up, so the tests can drive ready and failure.
vi.mock("../src/world/World", () => ({
  default: ({ onReady, onFail, onHere }) => (
    <div data-testid="world">
      <button onClick={onReady}>world ready</button>
      <button onClick={onFail}>world fails</button>
      <button onClick={() => onHere("bruinplan")}>go to BruinPlan</button>
      <button onClick={() => onHere("board")}>go to the board</button>
    </div>
  ),
}));

const realGetContext = HTMLCanvasElement.prototype.getContext;
function withWebGL() {
  HTMLCanvasElement.prototype.getContext = () => ({ getExtension: () => null });
}

beforeEach(() => {
  history.replaceState(null, "", "/");
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => {
  cleanup();
  HTMLCanvasElement.prototype.getContext = realGetContext;
});

// Without WebGL (the test/setup.js default) the list is the first view.
describe("App, list view", () => {
  it("renders every titled entry and every moment title on first render", () => {
    render(<App />);
    for (const entry of bands.flatMap((band) => band.entries)) {
      if (!entry.title) continue;
      expect(
        screen.getByRole("heading", { level: 3, name: new RegExp(entry.title) })
      ).toBeInTheDocument();
      for (const moment of entry.moments ?? []) {
        // A mini model's parts are tabs, and every part's text is in the page.
        if (entry.model) expect(screen.getByText(moment.caption)).toBeInTheDocument();
        else expect(screen.getByRole("heading", { level: 4, name: moment.title })).toBeInTheDocument();
      }
    }
  });

  it("points every nav link at a section that exists", () => {
    const { container } = render(<App />);
    for (const link of navLinks) {
      expect(container.querySelector(link.href)).not.toBeNull();
    }
  });

  it("gives every entry a unique slug id and every section a unique heading", () => {
    const { container } = render(<App />);
    for (const entry of bands.flatMap((band) => band.entries)) {
      if (entry.title) expect(container.querySelectorAll(`#${slugify(entry.title)}`)).toHaveLength(1);
    }
    const names = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(new Set(names).size).toBe(names.length);
  });

  it("scrolls a deep link to its entry", () => {
    history.replaceState(null, "", "/#ucla-devx");
    render(<App />);
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
    expect(Element.prototype.scrollIntoView.mock.contexts[0].id).toBe("ucla-devx");
  });

  it("hides 'Enter the world' without WebGL", () => {
    render(<App />);
    expect(screen.queryByRole("button", { name: "Enter the world" })).toBeNull();
  });
});

describe("App, world view", () => {
  beforeEach(withWebGL);

  it("opens the world first, with 'Skip to list' focused and the loading screen up", async () => {
    render(<App />);
    const skip = screen.getByRole("button", { name: "Skip to list" });
    expect(skip).toHaveFocus();
    expect(screen.getByRole("status")).toHaveTextContent("Loading the walls…");
    // The list's text is still in the DOM, just hidden.
    expect(document.getElementById("experience")).not.toBeNull();
    expect(await screen.findByTestId("world")).toBeInTheDocument();
  });

  it("keeps the loading screen up until the world draws its first frame", async () => {
    render(<App />);
    fireEvent.click(await screen.findByText("world ready"));
    expect(screen.queryByText("Loading the walls…")).toBeNull();
  });

  it("'Skip to list' writes ?list, shows the list with no failure notice", async () => {
    render(<App />);
    await screen.findByTestId("world");
    fireEvent.click(screen.getByRole("button", { name: "Skip to list" }));
    expect(window.location.search).toBe("?list");
    expect(screen.queryByTestId("world")).toBeNull();
    expect(screen.queryByText(/couldn't load/)).toBeNull();
    expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
  });

  it("opens the list at the landmark the scout stands on", async () => {
    render(<App />);
    fireEvent.click(await screen.findByText("go to BruinPlan"));
    fireEvent.click(screen.getByRole("button", { name: "Skip to list" }));
    expect(window.location.hash).toBe("#bruinplan");
    expect(document.getElementById("bruinplan")).toHaveFocus();
  });

  it("leaves the address clean from the board", async () => {
    render(<App />);
    fireEvent.click(await screen.findByText("go to the board"));
    fireEvent.click(screen.getByRole("button", { name: "Skip to list" }));
    expect(window.location.search).toBe("?list");
    expect(window.location.hash).toBe("");
  });

  it("falls back to the list with a notice when the world fails", async () => {
    render(<App />);
    fireEvent.click(await screen.findByText("world fails"));
    expect(window.location.search).toBe("?list");
    expect(screen.getByText("The 3D world couldn't load, so here's the list.")).toBeInTheDocument();
  });

  it("gives up on a world that never draws, after 15 s", async () => {
    vi.useFakeTimers();
    try {
      render(<App />);
      await act(() => vi.advanceTimersByTimeAsync(15000));
      expect(screen.getByText(/couldn't load/)).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("'Enter the world' from the list writes ?world and reopens it", async () => {
    history.replaceState(null, "", "/?list");
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Enter the world" }));
    expect(window.location.search).toBe("?world");
    expect(await screen.findByTestId("world")).toBeInTheDocument();
  });

  it("E from the list enters the world, but not with a modifier", async () => {
    history.replaceState(null, "", "/?list");
    render(<App />);
    fireEvent.keyDown(window, { code: "KeyE", metaKey: true });
    expect(window.location.search).toBe("?list");
    fireEvent.keyDown(window, { code: "KeyE" });
    expect(window.location.search).toBe("?world");
    expect(await screen.findByTestId("world")).toBeInTheDocument();
  });
});

describe("reveal", () => {
  afterEach(() => delete document.startViewTransition);

  it("swaps at once where the browser has no view transitions", () => {
    const update = vi.fn();
    reveal(update, "bottom");
    expect(update).toHaveBeenCalledOnce();
  });

  it("runs the swap inside a view transition, from the bar's edge with no button focused", () => {
    document.startViewTransition = vi.fn((fn) => fn());
    const update = vi.fn();
    reveal(update, "bottom");
    expect(document.startViewTransition).toHaveBeenCalledOnce();
    expect(update).toHaveBeenCalledOnce();
    expect(document.documentElement.style.getPropertyValue("--reveal-y")).toBe(`${window.innerHeight}px`);
  });
});
