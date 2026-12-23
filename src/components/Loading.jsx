// Covers the world until its first frame is drawn. Static (main bundle), so
// it shows while the world chunk is still downloading.
export default function Loading() {
  return (
    <div className="sky absolute inset-0 z-10 flex items-center justify-center">
      <p role="status" className="m-0 dispatch rounded-md bg-bg px-5 py-3 font-display text-xl text-ink">
        Loading the walls…
      </p>
    </div>
  );
}
