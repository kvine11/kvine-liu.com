import Ground from "../../components/Ground";
import NavBar from "../../components/NavBar";
import Eyebrow from "../../components/Eyebrow";
import BandHeading from "../../components/BandHeading";
import FadingRule from "../../components/FadingRule";
import ProjectEntry from "../../components/ProjectEntry";
import PlaceholderEntry from "../../components/PlaceholderEntry";
import Reveal from "../../components/Reveal";
import Contact from "../../components/Contact";
import Timeline from "./Timeline";
import { bands, profile } from "../../data/site";
import "./telemetry.css";

/**
 * Direction B: instrument panel. Wide name, condensed titles, and a
 * timeline of every entry that links down to it.
 */
export default function TelemetryApp() {
  return (
    <div data-variant="telemetry" className="bg-bg font-sans text-ink">
      <Ground>
        <div className="mx-auto w-full max-w-[960px]">
          <NavBar />
          <main>
            <header className="px-6 pt-20 pb-16 md:px-16 md:pt-28 md:pb-24">
              <Eyebrow className="mb-10">{profile.location}</Eyebrow>
              <h1 className="m-0 font-normal">
                <span className="block text-[clamp(18px,3.6vw,24px)] leading-none text-nav">
                  {profile.greeting}
                </span>
                <span className="tm-wide mt-3 block text-[clamp(44px,9vw,84px)] leading-[0.95] font-medium tracking-[-0.02em]">
                  {profile.name}
                </span>
              </h1>
              <p className="mt-10 max-w-[600px] text-[18px] leading-[1.6] text-pretty text-nav">
                {profile.bio}
              </p>
              <Timeline bands={bands} />
            </header>

            {bands.map((band, bandIndex) => (
              <section
                key={band.id}
                id={band.id}
                className={`px-6 md:px-16 ${bandIndex > 0 ? "pt-26" : ""}`}
              >
                <BandHeading name={band.name} />
                <FadingRule />
                {band.entries.map((entry, i) => {
                  const number = String(i + 1).padStart(2, "0");
                  return (
                    <Reveal key={entry.title ?? `${band.id}-${number}`}>
                      <div id={`${band.id}-${number}`} className="scroll-mt-8">
                        {entry.title ? (
                          <ProjectEntry {...entry} number={number} />
                        ) : (
                          <PlaceholderEntry number={number} />
                        )}
                      </div>
                      <FadingRule />
                    </Reveal>
                  );
                })}
              </section>
            ))}
          </main>
          <Contact />
        </div>
      </Ground>
    </div>
  );
}
