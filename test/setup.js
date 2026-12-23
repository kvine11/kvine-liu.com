// DOM matchers (toBeInTheDocument, toHaveAttribute, ...) for every test file.
import "@testing-library/jest-dom/vitest";

// Browser stubs for jsdom tests. Guarded so node-environment tests, which
// have no window, still load this file without crashing.
if (typeof window !== "undefined") {
  // Default: no reduced motion. Tests override with vi.spyOn or stubGlobal.
  window.matchMedia ??= (query) => ({
    matches: false,
    media: query,
    addEventListener() {},
    removeEventListener() {},
  });
  // Default: no WebGL, so App opens the list. jsdom's own getContext only
  // logs "not implemented".
  HTMLCanvasElement.prototype.getContext = () => null;
}
