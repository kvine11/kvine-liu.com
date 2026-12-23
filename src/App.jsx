import { useCallback, useEffect, useRef, useState } from "react";
import Ground from "./components/Ground";
import NavBar from "./components/NavBar";
import Hero from "./components/Hero";
import Descent from "./components/Descent";
import Contact from "./components/Contact";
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
    reducedMotion,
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
    el?.scrollIntoView?.();
    if (focus) el?.focus({ preventScroll: true });
  }, [view]);

  const toList = useCallback((slug) => {
    history.replaceState(null, "", `?list${slug ? `#${slug}` : ""}`);
    landing.current = { id: slug, focus: true };
    setView("list");
  }, []);

  const fail = useCallback(() => {
    setFailed(true);
    toList(null);
  }, [toList]);

  const toWorld = (slug) => {
    history.replaceState(null, "", `?world${slug ? `#${slug}` : ""}`);
    setFailed(false);
    setTarget(slug);
    setView("world");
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
          <Contact />
        </Ground>
      </div>
    </>
  );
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
