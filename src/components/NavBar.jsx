import { navLinks } from "../data/site";
import { PANEL, UNDERLINE } from "../lib/styles";

// The ::after strip pads the tap target to 44px tall without moving the text
// or stretching the focus ring.
const ITEM = `relative text-[15px] text-nav transition-colors duration-150 ease-out after:absolute after:inset-x-0 after:-inset-y-3 hover:text-ink hover:decoration-2 ${UNDERLINE}`;

export default function NavBar({ webgl = false, onEnterWorld }) {
  return (
    <nav className={`${PANEL} flex flex-wrap items-center justify-end gap-4 rounded-b-none py-6`}>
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
