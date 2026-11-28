/** A band's heading. Years live on each entry, not here. */
export default function BandHeading({ name }) {
  return (
    <h2 className="m-0 pb-6 text-[clamp(28px,6vw,36px)] leading-none font-normal tracking-[-0.03em] text-ink">
      {name}
    </h2>
  );
}
