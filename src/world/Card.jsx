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
    // Focus the card, not its close button, so the ring shows only once Tab reaches it.
    dialog.focus();
    return () => dialog.close?.();
  }, [board]);

  return createPortal(
    <dialog
      ref={ref}
      tabIndex={-1}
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
      // A click on the backdrop lands on the dialog itself, outside its box.
      onClick={(event) => {
        if (event.target !== ref.current) return;
        const box = ref.current.getBoundingClientRect();
        const inside =
          event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
        if (!inside) onClose();
      }}
      className={`${board ? "inset-x-3 bottom-20 w-auto" : "inset-x-0 bottom-0 w-full max-md:rounded-b-none!"} fixed top-auto z-30 m-0 outline-none focus-visible:outline-none max-h-[85vh] max-w-none overflow-y-auto glass glass-card px-6 pt-6 pb-6 text-ink backdrop:bg-ink/10 md:top-4 md:right-4 md:bottom-auto md:left-auto md:max-h-[calc(100dvh-112px)] md:w-[520px] md:max-w-[calc(100vw-32px)] md:px-8`}
    >
      {/* Pinned to the corner while a long card scrolls. No height, so the card
          hugs its text; solid, since pictures pass under it. The offset counts
          from inside the card's padding, hence the minus. */}
      <div className="sticky -top-3 z-10 -mt-3 -mr-3 mb-3 flex h-0 justify-end md:-mr-5">
        <button
          type="button"
          data-close
          onClick={onClose}
          aria-label="Close"
          className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-lg text-nav transition-colors duration-150 ease-out hover:bg-bg/70 hover:text-ink"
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
        <p className="mt-6 mb-0 flex flex-wrap gap-x-4 font-label text-sm text-label">
          <span>Now</span>
          <span className="text-ink">{profile.now.join(" · ")}</span>
        </p>
      )}
      <div className="mt-8 flex flex-wrap gap-x-6 gap-y-5 text-[17px]">
        {contactLinks.map((link) => (
          <a
            key={link.href}
            href={link.href}
            target={link.href.startsWith("mailto:") ? undefined : "_blank"}
            rel="noreferrer"
            // ::after pads the tap target to 44px tall.
            className={`relative text-ink after:absolute after:inset-x-0 after:-inset-y-[9px] hover:text-accent hover:decoration-2 ${UNDERLINE}`}
          >
            {link.label}
          </a>
        ))}
      </div>
    </div>
  );
}
