import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import Ground from "./components/Ground";
import NavBar from "./components/NavBar";
import Hero from "./components/Hero";
import Descent from "./components/Descent";
import WorldGate from "./components/WorldGate";
import { bands } from "./data/site";
import { slugify } from "./lib/slug";
import { hasWebGL, prefersReducedMotion, resolveView } from "./lib/view";
import { LINE } from "./lib/useInView";

const slugs = bands.flatMap((band) =>
  band.entries.filter((entry) => entry.title).map((entry) => slugify(entry.title))
);
const sections = [...bands.map((band) => band.id), "contact"];

function initialState() {
  const webgl = hasWebGL();
  const reducedMotion = prefersReducedMotion();
  const { view, scrollTo, target } = resolveView({
    search: window.location.search,
    hash: window.location.hash,
    webgl,
    slugs,
    sections,
  });
  return { webgl, reducedMotion, view, scrollTo, target };
}

export default function App() {
  const [init] = useState(initialState);
  const [view, setView] = useState(init.view);
  const [target, setTarget] = useState(init.target);
  const [failed, setFailed] = useState(false);
  // Where the list should land: { id, focus } after a switch, scroll only on load.
  const landing = useRef(init.scrollTo ? { id: init.scrollTo, focus: false } : null);

  useEffect(() => {
    if (view !== "list" || !landing.current) return;
    const { id, focus } = landing.current;
    landing.current = null;
    const el = (id && document.getElementById(id)) || document.querySelector("h1");
    el?.scrollIntoView?.({ behavior: "instant" });
    if (focus) el?.focus({ preventScroll: true });
  }, [view]);

  const toList = useCallback((slug) => {
    history.replaceState(null, "", `?list${slug ? `#${slug}` : ""}`);
    landing.current = { id: slug, focus: true };
    reveal(() => setView("list"), "bottom");
  }, []);

  // E enters the world from the list, as L leaves it.
  useEffect(() => {
    if (view !== "list" || !init.webgl) return;
    const keydown = (e) => {
      if (e.code !== "KeyE" || e.metaKey || e.ctrlKey || e.altKey || e.target.isContentEditable) return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      toWorld(slugInView());
    };
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  });

  const fail = useCallback(() => {
    setFailed(true);
    toList(null);
  }, [toList]);

  const toWorld = (slug) => {
    history.replaceState(null, "", `?world${slug ? `#${slug}` : ""}`);
    reveal(() => {
      setFailed(false);
      setTarget(slug);
      setView("world");
    }, "top");
  };

  return (
    <>
      {view === "world" && (
        <WorldGate
          target={target}
          reducedMotion={init.reducedMotion}
          onFail={fail}
          onList={toList}
        />
      )}
      {/* The list stays in the DOM in world mode, so its text is always there. */}
      <div hidden={view === "world"}>
        <Ground>
          {failed && (
            <p role="status" className="mx-auto mt-0 mb-4 w-fit rounded-md bg-bg px-3 py-2 text-center font-label text-sm text-label">
              The 3D world couldn't load, so here's the list.
            </p>
          )}
          <NavBar webgl={init.webgl} onEnterWorld={() => toWorld(slugInView())} />
          <main>
            <Hero />
            <Descent />
          </main>
        </Ground>
      </div>
    </>
  );
}

// The next view opens as a circle from the button that was pressed (or, from
// the L key, the edge its bar sits on) over the old one, which sinks back. The
// browser animates snapshots of the two, so nothing redraws while it runs.
// Without the API, or with reduced motion, the views just swap.
export function reveal(update, edge) {
  if (!document.startViewTransition || prefersReducedMotion()) return update();
  const w = window.innerWidth;
  const h = window.innerHeight;
  const box = document.activeElement?.getBoundingClientRect?.();
  const [x, y] = box?.width > 1 ? [box.x + box.width / 2, box.y + box.height / 2] : [w / 2, edge === "top" ? 0 : h];
  const root = document.documentElement.style;
  root.setProperty("--reveal-x", `${x}px`);
  root.setProperty("--reveal-y", `${y}px`);
  root.setProperty("--reveal-r", `${Math.hypot(Math.max(x, w - x), Math.max(y, h - y))}px`);
  document.startViewTransition(() => flushSync(update));
}

// The entry on the reading line (useInView's LINE), so "Enter the world" opens there.
// None while the hero is on screen: the world then starts at About Kevin.
function slugInView() {
  if (document.querySelector("h1").getBoundingClientRect().bottom > 0) return null;
  for (const el of document.querySelectorAll("[data-slug]")) {
    if (el.getBoundingClientRect().bottom > LINE) return el.dataset.slug;
  }
  return null;
}
