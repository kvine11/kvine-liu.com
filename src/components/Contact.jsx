import { contactLinks } from "../data/site";
import Reveal from "./Reveal";
import { WIDE, UNDERLINE } from "../lib/styles";

export default function Contact() {
  return (
    <Reveal>
      <footer
        id="contact"
        data-card
        className={`${WIDE} dispatch mb-[75vh] max-w-[640px] snap-start scroll-mt-24 pt-12 pb-12`}
      >
        {/* A paragraph, not a heading: the h2s stay one per wall. */}
        <p className="m-0 font-display text-[32px] leading-none font-medium text-ink">
          Say hi
        </p>
        <div className="mt-6 flex min-w-0 flex-wrap items-baseline gap-x-6 gap-y-3 text-[19px]">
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
      </footer>
    </Reveal>
  );
}
