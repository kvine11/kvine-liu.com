import { contactLinks } from "../data/site";
import { UNDERLINE } from "../lib/styles";

/** Ways to reach Kevin: a glass card under the hero's banner. */
export default function Contact() {
  return (
    <section
      id="contact"
      tabIndex={-1}
      aria-label="Contact"
      className="glass glass-card flex flex-wrap items-baseline gap-x-8 gap-y-4 px-7 py-6 outline-none md:px-12"
    >
      {/* A paragraph, not a heading: the h2s stay one per wall. */}
      <p className="m-0 font-display text-[32px] leading-none font-medium text-ink">Say hi</p>
      <div className="flex min-w-0 flex-wrap items-baseline gap-x-6 gap-y-5 text-[17px]">
        {contactLinks.map((link) => (
          <a
            key={link.href}
            href={link.href}
            target={link.href.startsWith("mailto:") ? undefined : "_blank"}
            rel="noreferrer"
            // ::after pads the tap target to 44px tall; the underline
            // and focus ring stay on the text.
            className={`relative text-ink transition-colors duration-150 ease-out after:absolute after:inset-x-0 after:-inset-y-[9px] hover:text-accent hover:decoration-2 ${UNDERLINE}`}
          >
            {link.label}
          </a>
        ))}
      </div>
    </section>
  );
}
