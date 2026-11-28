import Eyebrow from "./Eyebrow";
import { bands, profile } from "../data/site";
import { nowTitles } from "../lib/years";

export default function Hero() {
  const now = nowTitles(bands);

  return (
    <header className="px-6 pt-20 pb-16 md:px-16 md:pt-28 md:pb-24">
      <Eyebrow className="mb-10">{profile.location}</Eyebrow>

      {/* Greeting and name are one heading, so a screen reader gets
          "Hi, I'm Kevin Liu" rather than a stray fragment above a title. */}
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

      {/* Derived from entries whose year runs to "Present" — no copy to keep in sync. */}
      {now.length > 0 && (
        <p className="mt-8 mb-0 flex flex-wrap items-baseline gap-x-3 gap-y-1 font-mono text-xs text-label">
          <span>Now</span>
          <span className="text-ink">{now.join(" · ")}</span>
        </p>
      )}
    </header>
  );
}
