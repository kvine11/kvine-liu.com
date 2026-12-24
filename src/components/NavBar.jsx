import { navLinks } from "../data/site";
import { KEYCAP, UNDERLINE } from "../lib/styles";
import ScoutMark from "./ScoutMark";
import MusicToggle from "./MusicToggle";

// The ::after strip pads the tap target to 44px tall without moving the text
// or stretching the focus ring. On a phone the links wrap to two rows, so it
// pads less there: the rows' targets mustn't overlap.
const ITEM = `relative text-[15px] text-nav transition-colors duration-150 ease-out after:absolute after:inset-x-0 after:-inset-y-1.5 sm:after:-inset-y-3 hover:text-ink hover:decoration-2 ${UNDERLINE}`;

export default function NavBar({ webgl = false, onEnterWorld }) {
  // Glass, since it floats over the scene: its text is ink only (glass-card).
  return (
    <nav className="glass glass-card fixed top-4 left-1/2 z-40 flex w-max max-w-[calc(100vw-24px)] -translate-x-1/2 flex-wrap items-center justify-center gap-x-5 gap-y-3 px-5 py-2.5">
      {/* The scout: back to the hero, About Kevin. Its ::after pads the target to 44px. */}
      <a
        href="#top"
        aria-label="Home: about Kevin"
        title="Home"
        className="relative -my-1 -ml-1 block transition-transform duration-150 ease-out after:absolute after:-inset-2 hover:-translate-y-0.5"
      >
        <ScoutMark />
      </a>
      {navLinks.map((link) => (
        <a key={link.href} href={link.href} className={ITEM}>
          {link.label}
        </a>
      ))}
      {/* A button, not a link: it switches the view in place (PRD §7.3). */}
      {webgl && (
        <button type="button" onClick={onEnterWorld} className={`${ITEM} cursor-pointer`}>
          Enter the world
          {/* Its key (E, in App.jsx). A keycap isn't underlined: it's an inline box. */}
          <kbd aria-hidden="true" className={`${KEYCAP} ml-2 max-md:hidden`}>E</kbd>
        </button>
      )}
      <MusicToggle className="-my-2 -mr-3" />
    </nav>
  );
}
