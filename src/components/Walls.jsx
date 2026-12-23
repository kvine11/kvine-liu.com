import Crest from "./Crest";
import FadingRule from "./FadingRule";
import ProjectEntry from "./ProjectEntry";
import PlaceholderEntry from "./PlaceholderEntry";
import Reveal from "./Reveal";
import { PANEL } from "../lib/styles";
import { slugify } from "../lib/slug";
import { bands } from "../data/site";

/**
 * The list view's sections, one per band in site.js (one per ring in the
 * world). Numbering restarts per section and is derived from position.
 * Each titled entry's wrapper carries its slug as the id, for deep links.
 */
export default function Walls() {
  return (
    <div className="mt-16 flex flex-col gap-16">
      {bands.map((band, ring) => (
        <section key={band.id} id={band.id} className={`${PANEL} dispatch scroll-mt-8 py-2`}>
          <h2 className="m-0 flex items-center gap-3 pt-8 font-display text-[32px] font-medium text-ink">
            <Crest ring={ring} />
            {band.name}
          </h2>
          {band.entries.map((entry, i) => {
            const number = String(i + 1).padStart(2, "0");
            const slug = entry.title ? slugify(entry.title) : undefined;
            return (
              <Reveal key={slug ?? `${band.id}-${number}`}>
                {i > 0 && <FadingRule />}
                {/* lg+: hang the number column (44px + 48px gap) into the
                  panel's wider left padding so titles line up with the hero. */}
                <div
                  id={slug}
                  data-slug={slug}
                  // Focusable from script only, so switching from the world can land here.
                  tabIndex={slug ? -1 : undefined}
                  className="scroll-mt-8 outline-none lg:-ml-23"
                >
                  {entry.title ? (
                    <ProjectEntry {...entry} number={number} />
                  ) : (
                    <PlaceholderEntry number={number} />
                  )}
                </div>
              </Reveal>
            );
          })}
        </section>
      ))}
    </div>
  );
}
