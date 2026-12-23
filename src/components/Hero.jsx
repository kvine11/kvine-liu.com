import Eyebrow from "./Eyebrow";
import Contact from "./Contact";
import Roster from "./Roster";
import { profile } from "../data/site";

/**
 * The first stop, over the whole town from above: a parchment banner hung
 * from a rod, the name blurring into focus letter by letter, and beside it the
 * route, every entry at a glance. Ways to reach Kevin hang under the banner.
 * Scrolling from here flies in.
 */
export default function Hero() {
  return (
    <header id="top" className="mx-auto grid min-h-svh max-w-[1120px] snap-start items-start gap-10 pt-24 pb-12 md:pt-28 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <div className="grid gap-6">
        <div className="banner-drop">
          {/* The rod and its cords. */}
          <div aria-hidden="true" className="relative mx-auto h-4 w-[calc(100%+24px)] -translate-x-3 rounded-full bg-label shadow-[0_2px_4px_rgb(0_0_0/0.35)]" />
          <div className="banner relative bg-bg px-7 pt-10 pb-20 md:px-12 md:pt-12">
            <Eyebrow className="mb-6">{profile.location}</Eyebrow>

            {/* Greeting and name are one heading, so a screen reader gets
                "Hi, I'm Kevin Liu" rather than a stray fragment above a title. */}
            <h1 tabIndex={-1} className="m-0 font-normal outline-none">
              <span className="block text-[clamp(18px,3.6vw,26px)] leading-none text-nav">
                {profile.greeting}
              </span>
              <span className="mt-3 block font-display text-[clamp(64px,11vw,112px)] leading-[0.9] font-medium">
                {[...profile.name].map((letter, i) => (
                  <span key={i} className="letter-in inline-block whitespace-pre" style={{ animationDelay: `${150 + i * 70}ms` }}>
                    {letter}
                  </span>
                ))}
              </span>
            </h1>

            <p className="mt-8 max-w-[560px] text-[21px] leading-[1.5] text-pretty text-nav">{profile.bio}</p>

            {profile.now.length > 0 && (
              <p className="mt-6 mb-0 flex flex-wrap items-baseline gap-x-3 gap-y-1 font-label text-sm text-label">
                <span>Now</span>
                <span className="text-ink">{profile.now.join(" · ")}</span>
              </p>
            )}
          </div>
        </div>

        <Contact />
      </div>

      <div className="dispatch route-in rounded-md bg-bg px-6 py-6 lg:mt-16">
        <p className="m-0 font-display text-[28px] leading-none text-ink">Walls Overview</p>
        <Roster />
      </div>
    </header>
  );
}
