import photoSizes from "../data/photos.json";

/**
 * An org entry's moments: a title, an optional caption, an optional slide
 * deck, optional photos.
 * A photo's `src` is a key; `npm run photos` writes the two WebP widths and
 * records the size in photos.json so the image box is reserved up front.
 */
export default function Moments({ moments }) {
  // Photo moments sit two to a row; with an odd number the first runs wide.
  const pictured = moments.filter((moment) => moment.photos?.length > 0);
  const wide = pictured.length % 2 ? pictured[0] : null;
  return (
    <div className="mt-6 grid gap-6 md:grid-cols-2 md:gap-x-4">
      {moments.map((moment) => {
        const plain = !moment.caption && !moment.embed && !(moment.photos?.length > 0);
        return (
          <div
            key={moment.title}
            className={moment === wide || !moment.photos?.length ? "md:col-span-2" : ""}
          >
            <h4
              className={`m-0 font-normal ${
                plain ? "font-label text-sm text-label" : "text-[17px] text-ink"
              }`}
            >
              {moment.title}
            </h4>
            {moment.caption && (
              <p className="mt-2 mb-0 text-[17px] leading-[1.6] text-nav">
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

function Photo({ src, alt }) {
  const base = `/assets/orgs/${src}`;
  // A key missing from the manifest only loses the reserved box; the
  // site-data test keeps that from happening in the real data.
  const size = photoSizes[src] ?? {};
  return (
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
  );
}
