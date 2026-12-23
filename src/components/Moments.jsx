import photoSizes from "../data/photos.json";

/**
 * An entry's moments: a title, an optional caption, an optional slide deck,
 * optional photos. A caption makes it a section of a project's story: a bigger
 * title, full width.
 * A photo's `src` is a key; `npm run photos` writes the two WebP widths and
 * records the size in photos.json so the image box is reserved up front. With
 * `clip`, that picture is the poster of `<key>.mp4`.
 * A bare photo moment is a print taped to the card: a parchment mount, its
 * title written on the strip below, each print at its own slight tilt.
 */
const TILT = [-1.6, 1.3, -0.9, 1.8];
export default function Moments({ moments }) {
  // Bare photo moments sit two to a row; with an odd number the first runs wide.
  const pictured = moments.filter((moment) => moment.photos?.length > 0 && !moment.caption);
  const wide = pictured.length % 2 ? pictured[0] : null;
  return (
    <div className="mt-6 grid gap-6 md:grid-cols-2 md:gap-x-4">
      {moments.map((moment) => {
        const plain = !moment.caption && !moment.embed && !(moment.photos?.length > 0);
        const print = pictured.includes(moment) && !moment.embed;
        const span = moment === wide || moment.caption || !moment.photos?.length ? "md:col-span-2" : "";
        if (print)
          return (
            <div key={moment.title} className={`${span} grid gap-6 px-1 pt-3`}>
              {moment.photos.map((photo, i) => (
                <div
                  key={photo.src}
                  className="print flex flex-col"
                  style={{ "--tilt": `${TILT[(pictured.indexOf(moment) + i) % TILT.length]}deg` }}
                >
                  {i === 0 && (
                    <h4 className="order-last m-0 flex items-baseline justify-between gap-2 px-1 pt-3 pb-3 font-title text-[20px] leading-tight font-normal text-ink">
                      {moment.title}
                      {/* The print opens the full-size photo in a new tab. */}
                      {!photo.clip && (
                        <span aria-hidden="true" className="print-arrow font-sans text-[13px] text-ink">
                          ↗
                        </span>
                      )}
                    </h4>
                  )}
                  <Photo {...photo} />
                </div>
              ))}
            </div>
          );
        return (
          <div key={moment.title} className={`${span} ${moment.caption ? "mt-4" : ""}`}>
            <h4
              className={`m-0 font-normal ${
                plain
                  ? "font-label text-sm text-label"
                  : moment.caption
                    ? "font-title text-[24px] leading-[1.15] font-medium text-ink"
                    : "text-[17px] text-ink"
              }`}
            >
              {moment.title}
            </h4>
            {moment.caption && (
              <p className="mt-2 mb-0 text-[17px] leading-[1.6] whitespace-pre-line text-nav">
                {moment.caption}
              </p>
            )}
            {moment.embed && (
              // Mounted like a print but kept straight, since it's used, not just seen.
              <div className="print print-deck mt-6 pb-2.5">
                {/* Exactly 16:9 slides plus the viewer's 36px control bar, so no black bars. */}
                <div className="relative w-full pt-[calc(56.25%+36px)]">
                  <iframe
                    src={moment.embed}
                    title={`${moment.title} slides`}
                    loading="lazy"
                    allowFullScreen
                    className="absolute inset-0 block h-full w-full rounded-sm border-0"
                  />
                </div>
              </div>
            )}
            {moment.photos?.length > 0 && (
              <div className="mt-6 grid gap-6 px-1">
                {moment.photos.map((photo, i) => (
                  <Print key={photo.src} photo={photo} i={i} />
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// A photo mounted as a print with no title strip. A clip is played, not just
// looked at, so like the slide deck it stays straight, taped at the corners.
export function Print({ photo, i = 0 }) {
  return (
    <div
      className={`print pb-2.5 ${photo.clip ? "print-deck" : ""}`}
      style={photo.clip ? undefined : { "--tilt": `${TILT[i % TILT.length]}deg` }}
    >
      <Photo {...photo} />
    </div>
  );
}

// The arrow keys seek the clip, so they mustn't also reach the world, where
// they fly the scout to the next landmark.
const keepArrows = (e) => {
  if (e.key.startsWith("Arrow")) e.stopPropagation();
};

export function Photo({ src, alt, caption, clip }) {
  const base = `/assets/orgs/${src}`;
  // A key missing from the manifest only loses the reserved box; the
  // site-data test keeps that from happening in the real data.
  const size = photoSizes[src] ?? {};
  return (
    <figure className="m-0">
      {clip ? (
        <video
          src={`${base}.mp4`}
          poster={`${base}-1600.webp`}
          width={size.width}
          height={size.height}
          aria-label={alt}
          controls
          muted
          playsInline
          preload="none"
          onKeyDown={keepArrows}
          className="block h-auto w-full rounded-md"
        />
      ) : (
        <a
          href={`${base}-1600.webp`}
          target="_blank"
          rel="noreferrer"
          className="block overflow-hidden rounded-md"
        >
          <img
            src={`${base}-800.webp`}
            srcSet={`${base}-800.webp 800w, ${base}-1600.webp 1600w`}
            sizes="(min-width: 768px) 664px, 100vw"
            width={size.width}
            height={size.height}
            loading="lazy"
            decoding="async"
            alt={alt}
            className="block h-auto w-full"
          />
          <span className="sr-only">(opens full size)</span>
        </a>
      )}
      {caption && (
        <figcaption className="mt-2 font-label text-sm text-label">{caption}</figcaption>
      )}
    </figure>
  );
}
