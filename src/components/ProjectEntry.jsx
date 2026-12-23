import Icon from "./Icon";
import Moments from "./Moments";
import Showcase from "./Showcase";
import { UNDERLINE } from "../lib/styles";

const OUT =
  "text-accent transition-transform duration-150 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5";

/**
 * One filled entry: optional number, title with year at right, meta line,
 * description, skills (`tags`, hidden), moments, links. Everything after the title is optional.
 *
 * `href` makes the title itself the link. `links` renders a labelled row
 * per destination. An entry with neither ends there — the research
 * entries have private repos, so that's the normal case, not a gap.
 *
 * `model` shows the moments as a mini model of the project (Showcase).
 *
 * The list renders entries with ListEntry; keep link rules in step.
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
  moments,
  model,
}) {
  const hasLinks = links && links.length > 0;

  return (
    <div
      className={`grid grid-cols-1 items-start gap-4 ${
        number
          ? `md:grid-cols-[44px_minmax(0,1fr)] md:gap-12 ${hasLinks ? "py-11" : "py-9"}`
          : ""
      }`}
    >
      {/* No number in a world card: the entry then takes the full width. */}
      {number && (
        <span className="pt-2.5 font-label text-sm text-label tabular-nums">
          {number}
        </span>
      )}

      <div className="min-w-0">
        {/* In a card, the close button sits at the end of this row. */}
        <div className={`flex items-baseline justify-between gap-4 ${number ? "" : "pr-10"}`}>
          <h3 className="m-0 min-w-0 font-title text-[clamp(32px,8vw,40px)] leading-[1.05] font-medium">
            {href ? (
              <a
                href={href}
                target="_blank"
                rel="noreferrer"
                className="group inline-flex items-baseline gap-3 text-ink transition-colors duration-150 ease-out hover:text-accent"
              >
                <span className={`${UNDERLINE} group-hover:decoration-2`}>
                  {title}
                </span>
                <Icon name="out" className={OUT} />
              </a>
            ) : (
              title
            )}
          </h3>
          {year && (
            <span className="flex-none font-label text-sm whitespace-nowrap text-label tabular-nums">
              {year}
            </span>
          )}
        </div>

        {meta && (
          <p className="mt-2 mb-0 font-label text-sm text-label">{meta}</p>
        )}

        {description && (
          <p className="mt-4 mb-0 max-w-[520px] text-[17px] leading-[1.6] whitespace-pre-line text-nav">
            {description}
          </p>
        )}

        {/* Skills show only on the boards in the world, which are pixels, so
            screen readers get them here. */}
        {tags && tags.length > 0 && <p className="sr-only">Skills: {tags.join(", ")}</p>}

        {model ? (
          <div className="mt-6">
            <Showcase model={model} parts={moments} />
          </div>
        ) : (
          moments && moments.length > 0 && <Moments moments={moments} />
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
                <span className="w-10 flex-none font-label text-sm text-label tabular-nums transition-colors duration-150 ease-out group-hover:text-ink">
                  {link.year}
                </span>
                <span
                  className={`mr-auto text-[19px] transition-colors duration-150 ease-out group-hover:text-accent ${UNDERLINE} group-hover:decoration-2`}
                >
                  {link.label}
                </span>
                <Icon name="out" className={OUT} />
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
