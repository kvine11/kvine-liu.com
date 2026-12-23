import Crest from "./Crest";
import { UNDERLINE } from "../lib/styles";
import { slugify } from "../lib/slug";
import { bands } from "../data/site";

/**
 * Every entry on the first screen, one column per wall: number, title and
 * year, each a link to the entry in the descent below. Open slots are left out
 * but keep their place in the numbering, as the descent numbers them.
 */
export default function Roster() {
  return (
    <nav aria-label="All entries" className="mt-5 grid gap-5 md:grid-cols-3 lg:grid-cols-1">
      {bands.map((band, ring) => (
        <div key={band.id}>
          <p className="m-0 flex items-center gap-2 font-label text-sm text-label">
            <Crest ring={ring} className="h-5 w-4" />
            {band.name}
          </p>
          <ol className="m-0 mt-3 flex list-none flex-col gap-2 p-0">
            {band.entries.map((entry, i) => {
              if (!entry.title) return null;
              const slug = slugify(entry.title);
              return (
                <li key={slug}>
                  <a
                    href={`#${slug}`}
                    // The browser's own jump scrolls; this moves keyboard focus with it.
                    onClick={() =>
                      document
                        .getElementById(slug)
                        ?.focus({ preventScroll: true })
                    }
                    className="group flex items-baseline gap-3 text-ink"
                  >
                    <span className="w-5 flex-none font-label text-sm text-label tabular-nums">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span
                      className={`min-w-0 font-title text-[19px] leading-tight transition-colors duration-150 ease-out group-hover:text-accent ${UNDERLINE} group-hover:decoration-2`}
                    >
                      {entry.title}
                    </span>
                    {entry.year && (
                      <span className="ml-auto flex-none font-label text-sm text-label tabular-nums">
                        {entry.year}
                      </span>
                    )}
                  </a>
                </li>
              );
            })}
          </ol>
        </div>
      ))}
    </nav>
  );
}
