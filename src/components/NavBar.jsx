import { navLinks } from "../data/site";
import { UNDERLINE } from "../lib/styles";

// The ::after strip pads the tap target to 44px tall without moving the text
// or stretching the focus ring. On a phone the links wrap to two rows, so it
// pads less there: the rows' targets mustn't overlap.
const ITEM = `relative text-[15px] text-nav transition-colors duration-150 ease-out after:absolute after:inset-x-0 after:-inset-y-1.5 sm:after:-inset-y-3 hover:text-ink hover:decoration-2 ${UNDERLINE}`;

export default function NavBar({ webgl = false, onEnterWorld }) {
  // Glass, since it floats over the scene: its text is ink only (glass-card).
  return (
    <nav className="glass glass-card fixed top-4 left-1/2 z-40 flex w-max max-w-[calc(100vw-24px)] -translate-x-1/2 flex-wrap items-center justify-center gap-x-5 gap-y-3 px-5 py-2.5">
      {navLinks.map((link) => (
        <a key={link.href} href={link.href} className={ITEM}>
          {link.label}
        </a>
      ))}
      {/* A button, not a link: it switches the view in place (PRD §7.3). */}
      {webgl && (
        <button type="button" onClick={onEnterWorld} className={`${ITEM} cursor-pointer`}>
          Enter the world
        </button>
      )}
    </nav>
  );
}
