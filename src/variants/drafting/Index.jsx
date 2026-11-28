/**
 * A band as a drawing index: one line per entry (№ · title · org · years),
 * each a native disclosure holding the description, tags and links.
 */
export default function Index({ band }) {
  return (
    <ol className="m-0 list-none border-t border-ink/25 p-0">
      {band.entries.map((entry, i) => {
        const number = String(i + 1).padStart(2, "0");
        if (!entry.title) return null;
        return (
          <li key={entry.title} className="border-b border-ink/25">
            <details className="group">
              <summary className="grid cursor-pointer list-none grid-cols-[32px_minmax(0,1fr)_auto] items-baseline gap-4 py-4 md:grid-cols-[48px_minmax(0,1fr)_minmax(0,15rem)_8rem]">
                <span className="font-mono text-xs text-label tabular-nums">
                  {number}
                </span>
                <span className="df-display text-[clamp(20px,4vw,26px)] leading-tight transition-colors duration-150 ease-out group-hover:text-accent">
                  {entry.title}
                </span>
                <span className="hidden truncate font-mono text-xs text-label md:block">
                  {entry.meta}
                </span>
                <span className="flex items-baseline justify-end gap-3 font-mono text-xs whitespace-nowrap text-label tabular-nums">
                  {entry.year}
                  <span
                    aria-hidden="true"
                    className="w-3 text-ink group-open:hidden"
                  >
                    +
                  </span>
                  <span
                    aria-hidden="true"
                    className="hidden w-3 text-ink group-open:inline"
                  >
                    −
                  </span>
                </span>
              </summary>

              <div className="pb-6 md:pl-16">
                {entry.meta && (
                  <p className="m-0 mb-3 font-mono text-xs text-label md:hidden">
                    {entry.meta}
                  </p>
                )}
                <p className="m-0 max-w-[560px] text-[15px] leading-[1.6] text-nav">
                  {entry.description}
                </p>
                {entry.tags?.length > 0 && (
                  <ul className="mt-4 mb-0 flex list-none flex-wrap gap-2 p-0">
                    {entry.tags.map((tag) => (
                      <li
                        key={tag}
                        className="border border-ink/25 px-2 py-1 font-mono text-xs leading-4 text-nav"
                      >
                        {tag}
                      </li>
                    ))}
                  </ul>
                )}
                {entry.href && (
                  <a
                    href={entry.href}
                    target="_blank"
                    rel="noreferrer"
                    className="group/link mt-4 inline-flex items-baseline gap-2 font-mono text-xs text-ink transition-colors duration-150 ease-out hover:text-accent"
                  >
                    {entry.href.replace(/^https?:\/\//, "")}
                    <span className="text-accent transition-transform duration-150 ease-out group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5">
                      ↗
                    </span>
                  </a>
                )}
                {entry.links?.length > 0 && (
                  <div className="mt-4 flex flex-col">
                    {entry.links.map((link) => (
                      <a
                        key={link.href}
                        href={link.href}
                        target="_blank"
                        rel="noreferrer"
                        className="group/link flex items-baseline gap-3 border-t border-ink/15 py-3 text-ink"
                      >
                        <span className="w-10 flex-none font-mono text-xs text-label tabular-nums">
                          {link.year}
                        </span>
                        <span className="mr-auto text-[15px] transition-colors duration-150 ease-out group-hover/link:text-accent">
                          {link.label}
                        </span>
                        <span className="text-[13px] text-accent transition-transform duration-150 ease-out group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5">
                          ↗
                        </span>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </details>
          </li>
        );
      })}
    </ol>
  );
}
