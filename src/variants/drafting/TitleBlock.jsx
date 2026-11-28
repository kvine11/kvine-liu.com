function Cell({ label, children, className = "" }) {
  return (
    <div className={`bg-bg p-4 md:p-5 ${className}`}>
      <div className="font-mono text-xs text-label">{label}</div>
      <div className="mt-2">{children}</div>
    </div>
  );
}

/**
 * The hero as a drawing's title block: hairline cells, a label over each
 * value. Counts come from the bands, so nothing here is new copy.
 */
export default function TitleBlock({ profile, bands }) {
  const counts = bands
    .map((band) => `${band.entries.filter((e) => e.title).length} ${band.name}`)
    .join(" · ");

  return (
    <div className="grid grid-cols-2 gap-px border border-ink/25 bg-ink/25 md:grid-cols-[minmax(0,1fr)_16rem]">
      <Cell label="Name" className="col-span-2 md:col-span-1 md:row-span-3">
        <h1 className="m-0 font-normal">
          <span className="block text-[clamp(18px,3.6vw,24px)] leading-none text-nav">
            {profile.greeting}
          </span>
          <span className="df-display mt-3 block text-[clamp(44px,9vw,76px)] leading-[0.95] font-medium tracking-[-0.03em]">
            {profile.name}
          </span>
        </h1>
      </Cell>
      <Cell label="Location">
        <span className="text-[15px]">{profile.location}</span>
      </Cell>
      <Cell label="Sheet">
        <span className="font-mono text-[15px] tabular-nums">01 / 01</span>
      </Cell>
      <Cell label="Contents" className="col-span-2 md:col-span-1">
        <span className="text-[15px]">{counts}</span>
      </Cell>
    </div>
  );
}
