import { parseYears } from "../years";

/** One row per entry, numbered by position like the bands themselves. */
export function timelineRows(bands, current) {
  return bands.flatMap((band) =>
    band.entries
      .map((entry, i) => ({
        ...entry,
        anchor: `${band.id}-${String(i + 1).padStart(2, "0")}`,
        span: parseYears(entry.year, current),
      }))
      .filter((row) => row.title)
  );
}

/**
 * The project timeline: real spans from each entry's `year`. Ongoing work
 * takes the accent and fades out past the right edge instead of ending.
 */
export default function Timeline({
  bands,
  current = new Date().getFullYear(),
}) {
  const rows = timelineRows(bands, current);
  if (rows.length === 0) return null;

  const first = Math.min(...rows.map((r) => r.span.start));
  const years = Array.from(
    { length: current - first + 1 },
    (_, i) => first + i
  );
  const at = (year) => ((year - first) / years.length) * 100;

  return (
    <figure className="m-0 mt-16" aria-label="Project timeline">
      <ol className="m-0 list-none p-0">
        {rows.map((row) => (
          <li key={row.anchor}>
            <a
              href={`#${row.anchor}`}
              className="group grid grid-cols-[7rem_minmax(0,1fr)] items-center gap-4 py-1 md:grid-cols-[12rem_minmax(0,1fr)]"
            >
              <span className="truncate font-mono text-[11px] text-nav transition-colors duration-150 ease-out group-hover:text-accent">
                {row.title}
              </span>
              <span className="relative h-2">
                <span className="absolute inset-x-0 top-1/2 h-px bg-ink/10" />
                <span
                  className={`absolute inset-y-0 rounded-sm transition-colors duration-150 ease-out ${
                    row.span.ongoing
                      ? "bg-accent"
                      : "bg-ink/40 group-hover:bg-ink/70"
                  }`}
                  style={{
                    left: `${at(row.span.start)}%`,
                    width: `${at(row.span.end + 1) - at(row.span.start)}%`,
                    ...(row.span.ongoing && {
                      maskImage:
                        "linear-gradient(to right, #000 60%, transparent)",
                    }),
                  }}
                />
              </span>
            </a>
          </li>
        ))}
      </ol>
      <div className="mt-3 grid grid-cols-[7rem_minmax(0,1fr)] gap-4 md:grid-cols-[12rem_minmax(0,1fr)]">
        <span />
        <span className="relative h-4 font-mono text-[11px] text-label tabular-nums">
          {years.map((year) => (
            <span
              key={year}
              className="absolute top-0"
              style={{ left: `${at(year)}%` }}
            >
              {year}
            </span>
          ))}
        </span>
      </div>
    </figure>
  );
}
