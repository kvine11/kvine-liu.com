import { Component, Suspense, lazy, useEffect, useRef, useState } from "react";
import Loading from "./Loading";
import { KEYCAP, UNDERLINE } from "../lib/styles";

// Everything under src/world/ is this lazy chunk; this file stays in the main
// bundle so the boundary can catch the chunk failing to download (PRD §7.4).
const World = lazy(() => import("../world/World"));

const READY_TIMEOUT_MS = 15000;

class WorldBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export default function WorldGate({ target, reducedMotion, onFail, onList }) {
  const [ready, setReady] = useState(false);
  const [here, setHere] = useState(null);
  const skipRef = useRef(null);

  // Entering the world puts focus on the way back out.
  useEffect(() => skipRef.current?.focus(), []);

  useEffect(() => {
    if (ready) return;
    const timer = setTimeout(onFail, READY_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [ready, onFail]);

  return (
    <div className="sky fixed inset-0 z-20">
      <button
        ref={skipRef}
        type="button"
        aria-label="Skip to list"
        onClick={() => onList(here === "board" ? null : here)} // the board has no list entry
        // The way out while the world loads. Once it's up, the bar's places panel
        // carries "Skip to list" and this stays as a skip link: hidden until
        // the keyboard reaches it, first in the tab order.
        className={`${ready ? "not-focus-visible:sr-only" : ""} glass group absolute bottom-4 left-1/2 z-20 flex h-11 -translate-x-1/2 cursor-pointer items-center justify-center gap-2 px-5 text-[15px] whitespace-nowrap text-ink transition-colors duration-150 ease-out hover:text-accent`}
      >
        <span className={`${UNDERLINE} group-hover:decoration-2`}>Skip to list</span>
        <kbd aria-hidden="true" className={`${KEYCAP} max-md:hidden`}>L</kbd>
      </button>
      <WorldBoundary onFail={onFail}>
        <Suspense fallback={null}>
          <World
            target={target}
            reducedMotion={reducedMotion}
            onFail={onFail}
            onList={onList}
            onReady={() => setReady(true)}
            onHere={setHere}
          />
        </Suspense>
      </WorldBoundary>
      {!ready && <Loading />}
    </div>
  );
}
