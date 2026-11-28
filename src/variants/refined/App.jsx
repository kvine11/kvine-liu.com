import Ground from "../../components/Ground";
import NavBar from "../../components/NavBar";
import Eyebrow from "../../components/Eyebrow";
import BandHeading from "../../components/BandHeading";
import FadingRule from "../../components/FadingRule";
import ProjectEntry from "../../components/ProjectEntry";
import PlaceholderEntry from "../../components/PlaceholderEntry";
import Reveal from "../../components/Reveal";
import Contact from "../../components/Contact";
import { bands, profile } from "../../data/site";
import { parseYears } from "../years";

/** What's ongoing, straight from the entries' years. */
export function nowTitles(allBands) {
  return allBands
    .flatMap((band) => band.entries)
    .filter((entry) => entry.title && parseYears(entry.year).ongoing)
    .map((entry) => entry.title);
}

/**
 * Direction A: the current site, tightened. Adds a "Now" line under the bio
 * and, on wide screens, hangs entry numbers into the left margin so titles
 * line up with the hero text.
 */
export default function RefinedApp() {
  const now = nowTitles(bands);

  return (
    <Ground>
      <div className="mx-auto w-full max-w-[840px]">
        <NavBar />
        <main>
          <header className="px-6 pt-20 pb-16 md:px-16 md:pt-28 md:pb-24">
            <Eyebrow className="mb-10">{profile.location}</Eyebrow>
            <h1 className="m-0 font-normal">
              <span className="block text-[clamp(18px,3.6vw,26px)] leading-none tracking-[-0.01em] text-nav">
                {profile.greeting}
              </span>
              <span className="mt-3 block text-[clamp(46px,9vw,72px)] leading-[0.98] tracking-[-0.04em]">
                {profile.name}
              </span>
            </h1>
            <p className="mt-10 max-w-[600px] text-[19px] leading-[1.6] text-pretty text-nav">
              {profile.bio}
            </p>
            {now.length > 0 && (
              <p className="mt-8 mb-0 flex flex-wrap items-baseline gap-x-3 gap-y-1 font-mono text-xs text-label">
                <span>Now</span>
                <span className="text-ink">{now.join(" · ")}</span>
              </p>
            )}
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
                    {/* 92px = number column + gap: the title lands on the hero's left edge. */}
                    <div className="lg:-ml-23">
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
  );
}
