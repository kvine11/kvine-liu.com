import { contactLinks } from "../data/site";
import Reveal from "./Reveal";
import { PANEL, UNDERLINE } from "../lib/styles";

export default function Contact() {
  return (
    <Reveal>
      <footer id="contact" className={`${PANEL} dispatch mt-16 pt-24 pb-16 md:pb-18`}>
        {/* Same lg hang as the entries, so "Say hi" sits in the number
            column and the links line up with the titles. */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-[44px_minmax(0,1fr)] md:gap-12 lg:-ml-23">
          {/* The 44px track lines this label up with the project numbers; the
            label itself runs on into the 48px gutter rather than wrapping. */}
          <span className="font-label text-sm whitespace-nowrap text-label">
            Say hi
          </span>
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-6 gap-y-3 text-[17px]">
            {contactLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                target={link.href.startsWith("mailto:") ? undefined : "_blank"}
                rel="noreferrer"
                // ::after pads the tap target to 44px tall; the underline
                // and focus ring stay on the text.
                className={`relative text-ink transition-colors duration-150 ease-out after:absolute after:inset-x-0 after:-inset-y-[9px] hover:decoration-2 ${UNDERLINE}`}
              >
                {link.label}
              </a>
            ))}
          </div>
        </div>
      </footer>
    </Reveal>
  );
}
