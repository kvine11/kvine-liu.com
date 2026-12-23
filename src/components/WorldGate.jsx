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
  const [card, setCard] = useState(null);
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
        onClick={() => onList(card === "board" ? null : card)} // the board has no list entry
        // Sits in the gap World leaves in the middle of its bottom bar, but lives
        // here so it works before the world has loaded.
        // The bar behind it is glass, so it only needs its own while alone.
        className={`${ready ? "rounded-full" : "glass"} group absolute bottom-4.5 left-1/2 z-20 flex h-11 w-28 -translate-x-1/2 cursor-pointer items-center justify-center gap-2 text-[15px] whitespace-nowrap text-ink transition-colors duration-150 ease-out hover:text-accent md:bottom-5.5 md:w-40`}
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
            onCardChange={setCard}
          />
        </Suspense>
      </WorldBoundary>
      {!ready && <Loading />}
    </div>
  );
}
