import ListEntry from "./ListEntry";
import PlaceholderEntry from "./PlaceholderEntry";
import FadingRule from "./FadingRule";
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
 * The expedition, outer wall to centre: one stop per landmark, each holding
 * its entry, while the map behind flies there. A wall has no card of its own:
 * its name is carved into it on the map (TownMap), and its h2 is for screen
 * readers. An open slot ({}) rides at the foot of its wall's last card.
 * Every entry is in the DOM; the scroll only decides which card is lit.
 * Numbering restarts per wall and comes from position. Each titled entry's
 * stop carries its slug as the id, for deep links.
 */
const lastTitled = (band) => band.entries.findLastIndex((entry) => entry.title);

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
          <h2 className="sr-only">{band.name}</h2>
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
                className="relative min-h-svh snap-start scroll-mt-0 pt-24 pb-24 outline-none max-lg:pt-[36vh]"
              >
                <div data-card className={`${CARD} lg:ml-auto lg:w-[min(48vw,640px)]`}>
                  <ListEntry {...entry} number={String(i + 1).padStart(2, "0")} />
                  {i === lastTitled(band) &&
                    band.entries.map((open, k) =>
                      open.title ? null : (
                        <div key={k}>
                          <FadingRule />
                          <PlaceholderEntry number={String(k + 1).padStart(2, "0")} />
                        </div>
                      )
                    )}
                </div>
              </div>
            );
          })}
        </section>
      ))}
    </>
  );
}
