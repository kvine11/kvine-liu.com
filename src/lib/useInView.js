import { useEffect, useState } from "react";

// The reading line, this far below the top of the viewport: just under the
// floating nav, where a jumped-to entry lands. App's slugInView() reads the
// same line, so the dial and "Enter the world" agree on the entry in view.
export const LINE = 100;

/**
 * The id, of `ids`, whose element crosses the reading line.
 * Keeps the last one while nothing crosses (gaps, headers). `ids` must be a
 * stable array (a module-scope constant).
 */
export function useInView(ids) {
  const [active, setActive] = useState(ids[0]);
  const key = ids.join();

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const crossing = new Set();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) crossing.add(entry.target.id);
          else crossing.delete(entry.target.id);
        }
        // Several at once (a short entry): the first in document order.
        const first = ids.find((id) => crossing.has(id));
        if (first) setActive(first);
      },
      // shortcut: the line is measured once per mount, so a resize leaves it a
      // little off until the next mount; fine for a reading hint.
      { rootMargin: `-${LINE}px 0px -${Math.max(0, window.innerHeight - LINE - 1)}px 0px` }
    );
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [key]);

  return active;
}
