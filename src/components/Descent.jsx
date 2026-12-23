import Crest from "./Crest";
import ListEntry from "./ListEntry";
import PlaceholderEntry from "./PlaceholderEntry";
import TownMap from "./TownMap";
import { useEffect } from "react";
import { useInView } from "../lib/useInView";
import { STOP_IDS, stopOf } from "../lib/route";
import { slugify } from "../lib/slug";
import { bands } from "../data/site";

// A stop's card, liquid glass over the map beside the landmark: on the right
// at lg, under it below. The camera fades it in and out.
const CARD =
  "glass glass-card px-6 py-2 will-change-transform focus-within:!opacity-100 focus-within:![transform:none] md:px-10";

/**
 * The expedition, outer wall to centre: per wall an arrival card, then one
 * stop per landmark, each holding its entry, while the map behind flies there.
 * Every entry is in the DOM; the scroll only decides which card is lit.
 * Numbering restarts per wall and comes from position. Each titled entry's
 * stop carries its slug as the id, for deep links.
 */
export default function Descent() {
  const stop = stopOf(useInView(STOP_IDS));

  // One scroll, one stop: the page snaps to each stop, a screen apart.
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("snap-route");
    return () => root.classList.remove("snap-route");
  }, []);

  return (
    <>
      <TownMap active={stop.slug} />
      {bands.map((band, ring) => (
        <section key={band.id} id={band.id} className="scroll-mt-24">
          <div id={`${band.id}-arrival`} className="relative min-h-svh snap-start scroll-mt-0 pt-24 max-lg:pt-[30vh]">
            <div data-card className={`${CARD} lg:mx-auto lg:w-[min(56vw,640px)]`}>
              <header className="flex flex-col gap-3 py-8">
                <div className="flex items-center gap-4">
                  <Crest ring={ring} className="h-14 w-12" />
                  <h2 className="m-0 font-display text-[clamp(52px,8vw,84px)] leading-none font-medium text-ink">
                    {band.name}
                  </h2>
                </div>
              </header>
              {band.entries.map((entry, i) =>
                entry.title ? null : (
                  <PlaceholderEntry key={i} number={String(i + 1).padStart(2, "0")} />
                )
              )}
            </div>
          </div>

          {band.entries.map((entry, i) => {
            if (!entry.title) return null;
            const slug = slugify(entry.title);
            return (
              <div
                key={slug}
                id={slug}
                data-slug={slug}
                // Focusable from script only, so switching from the world can land here.
                tabIndex={-1}
                className="relative min-h-svh snap-start scroll-mt-0 pt-24 pb-24 outline-none max-lg:pt-[30vh]"
              >
                <div data-card className={`${CARD} lg:ml-auto lg:w-[min(48vw,640px)]`}>
                  <ListEntry {...entry} number={String(i + 1).padStart(2, "0")} />
                </div>
              </div>
            );
          })}
        </section>
      ))}
    </>
  );
}
