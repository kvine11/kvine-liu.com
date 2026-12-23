import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import Icon from "../components/Icon";
import ProjectEntry from "../components/ProjectEntry";
import { bands, contactLinks, profile } from "../data/site";
import { slugify } from "../lib/slug";
import { UNDERLINE } from "../lib/styles";

const entryFor = (id) =>
  bands.flatMap((band) => band.entries).find((entry) => entry.title && slugify(entry.title) === id);

// The info card (PRD §5.6): a native modal dialog, portaled to <body> so it
// sits outside the world's aria-hidden canvas. showModal() makes the rest of
// the page inert; Esc and the close button close it. The board card is what the
// world opens with, so it isn't modal: Skip to list, Places and Next stay live.
export default function Card({ id, onClose }) {
  const ref = useRef(null);
  const board = id === "board";
  const entry = board ? null : entryFor(id);
  const label = entry ? entry.title : "About Kevin";

  useEffect(() => {
    const dialog = ref.current;
    if (dialog.showModal && !dialog.open && !board) dialog.showModal();
    else dialog.setAttribute("open", "");
    dialog.querySelector("[data-close]")?.focus();
    return () => dialog.close?.();
  }, [board]);

  return createPortal(
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          onClose();
        }
      }}
      className={`${board ? "inset-x-3 bottom-20 w-auto" : "inset-x-0 bottom-0 w-full max-md:rounded-b-none!"} fixed top-auto z-30 m-0 max-h-[85vh] max-w-none overflow-y-auto glass glass-card px-6 pt-6 pb-6 text-ink backdrop:bg-ink/10 md:top-4 md:right-4 md:bottom-auto md:left-auto md:max-h-[calc(100dvh-32px)] md:w-fit md:max-w-[560px] md:min-w-80 md:px-8`}
    >
      {/* In the corner, not on a row of its own, so the card hugs its text. */}
      <div className="absolute top-3 right-3">
        <button
          type="button"
          data-close
          onClick={onClose}
          aria-label="Close"
          className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-lg text-nav hover:text-ink"
        >
          <Icon name="close" />
        </button>
      </div>
      {entry ? (
        <>
          <h2 className="sr-only">{entry.title}</h2>
          <ProjectEntry {...entry} />
        </>
      ) : (
        <BoardContent />
      )}
    </dialog>,
    document.body
  );
}

function BoardContent() {
  return (
    <div>
      <h2 className="m-0 pr-10 font-display text-[44px] leading-none font-medium">{profile.name}</h2>
      <p className="mt-4 mb-0 text-[17px] leading-[1.6] text-nav">{profile.bio}</p>
      {profile.now.length > 0 && (
        <p className="mt-6 mb-0 flex flex-wrap gap-x-3 font-label text-sm text-label">
          <span>Now</span>
          <span className="text-ink">{profile.now.join(" · ")}</span>
        </p>
      )}
      <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-[17px]">
        {contactLinks.map((link) => (
          <a
            key={link.href}
            href={link.href}
            target={link.href.startsWith("mailto:") ? undefined : "_blank"}
            rel="noreferrer"
            className={`text-ink hover:text-accent hover:decoration-2 ${UNDERLINE}`}
          >
            {link.label}
          </a>
        ))}
      </div>
    </div>
  );
}
