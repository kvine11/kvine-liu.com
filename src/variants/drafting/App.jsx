import Ground from "../../components/Ground";
import NavBar from "../../components/NavBar";
import BandHeading from "../../components/BandHeading";
import Reveal from "../../components/Reveal";
import Contact from "../../components/Contact";
import TitleBlock from "./TitleBlock";
import Index from "./Index";
import { bands, profile } from "../../data/site";
import "./drafting.css";

// A drawing sheet is paper first: without a stored choice, open in the light
// theme. Runs at import, before ThemeToggle reads the theme on mount.
try {
  if (typeof document !== "undefined" && !localStorage.getItem("theme")) {
    document.documentElement.dataset.theme = "light";
  }
} catch {
  // Private browsing: keep whatever the inline script chose.
}

/** Direction C: a technical drawing sheet with a title block and an index. */
export default function DraftingApp() {
  return (
    <div data-variant="drafting" className="bg-bg font-sans text-ink">
      <Ground>
        <div className="mx-auto w-full max-w-[960px]">
          <NavBar />
          <main>
            <header className="px-6 pt-16 pb-16 md:px-16 md:pt-24 md:pb-24">
              <TitleBlock profile={profile} bands={bands} />
              <p className="mt-10 max-w-[600px] text-[19px] leading-[1.6] text-pretty text-nav">
                {profile.bio}
              </p>
            </header>

            {bands.map((band, bandIndex) => (
              <section
                key={band.id}
                id={band.id}
                className={`px-6 md:px-16 ${bandIndex > 0 ? "pt-24" : ""}`}
              >
                <BandHeading name={band.name} />
                <Reveal>
                  <Index band={band} />
                </Reveal>
              </section>
            ))}
          </main>
          <Contact />
        </div>
      </Ground>
    </div>
  );
}
