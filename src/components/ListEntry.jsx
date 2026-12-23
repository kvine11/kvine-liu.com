import Icon from "./Icon";
import Moments from "./Moments";
import Showcase from "./Showcase";
import { UNDERLINE } from "../lib/styles";

const OUT =
  "text-accent transition-transform duration-150 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5";

/**
 * One entry in the list's descent, as a field report: a stamp column (number,
 * year, meta) beside the dossier. The world's cards use ProjectEntry, which
 * copies these link rules: keep the two in step.
 */
export default function ListEntry({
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
    <div className="grid grid-cols-1 items-start gap-4 py-9 md:grid-cols-[160px_minmax(0,1fr)] md:gap-x-10 md:gap-y-0">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 md:block">
        <span className="block font-display text-[44px] leading-none font-medium text-ink tabular-nums">
          {number}
        </span>
        {year && (
          <span className="block font-label text-sm text-label tabular-nums md:mt-3">
            {year}
          </span>
        )}
        {meta && (
          <span className="block font-label text-sm text-label md:mt-1">
            {meta}
          </span>
        )}
      </div>

      <div className="min-w-0">
        <h3 className="m-0 font-title text-[clamp(32px,8vw,40px)] leading-[1.05] font-medium">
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

        {description && (
          <p className="mt-4 mb-0 max-w-[620px] text-[17px] leading-[1.6] whitespace-pre-line text-nav">
            {description}
          </p>
        )}

        {tags?.length > 0 && (
          <div className="mt-6">
            <h4 className="m-0 font-label text-sm font-medium text-ink">Skills</h4>
            <ul className="m-0 mt-2.5 flex list-none flex-wrap gap-2 p-0">
              {tags.map((tag) => (
                <li
                  key={tag}
                  className="rounded-full border border-ink/15 bg-white/45 px-3 py-1 font-label text-sm leading-5 text-ink shadow-[inset_0_1px_0_rgb(255_255_255/0.7)]"
                >
                  {tag}
                </li>
              ))}
            </ul>
          </div>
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

      {/* Under both columns, so pictures and clips get the card's full width. */}
      {moments && moments.length > 0 && (
        <div className="min-w-0 md:col-span-2">
          {model ? (
            <div className="mt-6">
              <Showcase model={model} parts={moments} />
            </div>
          ) : (
            <Moments moments={moments} />
          )}
        </div>
      )}
    </div>
  );
}
