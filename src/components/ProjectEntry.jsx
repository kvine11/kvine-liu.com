/**
 * One filled entry: number, title with year at right, meta line,
 * description, tags, links.
 *
 * `href` makes the title itself the link. `links` renders a labelled row
 * per destination. An entry with neither ends after its tags — the research
 * entries have private repos, so that's the normal case, not a gap.
 */
export default function ProjectEntry({
  number,
  title,
  year,
  meta,
  description,
  tags,
  href,
  links,
}) {
  const hasLinks = links && links.length > 0;

  return (
    <div
      className={`grid grid-cols-1 items-start gap-4 md:grid-cols-[44px_minmax(0,1fr)] md:gap-12 ${
        hasLinks ? "py-11" : "py-9"
      }`}
    >
      <span className="pt-2.5 font-mono text-xs text-label tabular-nums">
        {number}
      </span>

      <div className="min-w-0">
        <div className="flex items-baseline justify-between gap-4">
          <h3 className="m-0 min-w-0 text-[clamp(26px,7vw,32px)] font-normal tracking-[-0.03em]">
            {href ? (
              <a
                href={href}
                target="_blank"
                rel="noreferrer"
                className="group inline-flex items-baseline gap-3 text-ink transition-colors duration-150 ease-out hover:text-accent"
              >
                {title}
                <span
                  aria-hidden="true"
                  className="text-[15px] text-accent transition-transform duration-150 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                >
                  ↗
                </span>
              </a>
            ) : (
              title
            )}
          </h3>
          {year && (
            <span className="flex-none font-mono text-xs whitespace-nowrap text-label tabular-nums">
              {year}
            </span>
          )}
        </div>

        {meta && (
          <p className="mt-2 mb-0 font-mono text-xs text-label">{meta}</p>
        )}

        <p className="mt-4 mb-0 max-w-[520px] text-[15px] leading-[1.6] text-nav">
          {description}
        </p>

        {tags && tags.length > 0 && (
          <ul className="mt-5 mb-0 flex list-none flex-wrap gap-2 p-0">
            {tags.map((tag) => (
              <li
                key={tag}
                className="rounded-md border border-ink/16 bg-ink/5 px-2 py-1 font-mono text-xs leading-4 text-nav"
              >
                {tag}
              </li>
            ))}
          </ul>
        )}

        {hasLinks && (
          <div className="mt-8 flex min-w-0 flex-col">
            {links.map((link, i) => (
              <a
                key={link.href}
                href={link.href}
                target="_blank"
                rel="noreferrer"
                className={`group flex items-baseline gap-3 py-4 text-ink ${
                  i < links.length - 1 ? "border-b border-divider" : ""
                }`}
              >
                <span className="w-10 flex-none font-mono text-xs text-label tabular-nums transition-colors duration-150 ease-out group-hover:text-ink">
                  {link.year}
                </span>
                <span className="mr-auto text-[17px] transition-colors duration-150 ease-out group-hover:text-accent">
                  {link.label}
                </span>
                <span className="text-[13px] text-accent transition-transform duration-150 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                  ↗
                </span>
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
