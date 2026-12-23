import photoSizes from "../data/photos.json";

/**
 * An entry's moments: a title, an optional caption, an optional slide deck,
 * optional photos. A caption makes it a section of a project's story: a bigger
 * title, full width.
 * A photo's `src` is a key; `npm run photos` writes the two WebP widths and
 * records the size in photos.json so the image box is reserved up front. With
 * `clip`, that picture is the poster of `<key>.mp4`.
 */
export default function Moments({ moments }) {
  // Bare photo moments sit two to a row; with an odd number the first runs wide.
  const pictured = moments.filter((moment) => moment.photos?.length > 0 && !moment.caption);
  const wide = pictured.length % 2 ? pictured[0] : null;
  return (
    <div className="mt-6 grid gap-6 md:grid-cols-2 md:gap-x-4">
      {moments.map((moment) => {
        const plain = !moment.caption && !moment.embed && !(moment.photos?.length > 0);
        return (
          <div
            key={moment.title}
            className={`${moment === wide || moment.caption || !moment.photos?.length ? "md:col-span-2" : ""} ${moment.caption ? "mt-4" : ""}`}
          >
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
              <iframe
                src={moment.embed}
                title={`${moment.title} slides`}
                loading="lazy"
                allowFullScreen
                // 16:9 slides plus the viewer's own control bar
                className="mt-3 block aspect-[16/9.8] w-full rounded-md border border-divider"
              />
            )}
            {moment.photos?.length > 0 && (
              <div className="mt-3 grid gap-4">
                {moment.photos.map((photo) => (
                  <Photo key={photo.src} {...photo} />
                ))}
              </div>
            )}
          </div>
        );
      })}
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
