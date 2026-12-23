import Eyebrow from "./Eyebrow";
import { profile } from "../data/site";
import { PANEL } from "../lib/styles";

export default function Hero() {
  return (
    <header className={`${PANEL} rounded-t-none pt-20 pb-16 md:pt-28 md:pb-24`}>
      <Eyebrow className="mb-10">{profile.location}</Eyebrow>

      {/* Greeting and name are one heading, so a screen reader gets
          "Hi, I'm Kevin Liu" rather than a stray fragment above a title. */}
      <h1 tabIndex={-1} className="m-0 font-normal outline-none">
        <span className="block text-[clamp(18px,3.6vw,26px)] leading-none text-nav">
          {profile.greeting}
        </span>
        <span className="mt-3 block font-display text-[clamp(60px,11vw,96px)] leading-[0.9] font-medium">
          {profile.name}
        </span>
      </h1>

      <p className="mt-10 max-w-[600px] text-[21px] leading-[1.5] text-pretty text-nav">
        {profile.bio}
      </p>

      {profile.now.length > 0 && (
        <p className="mt-8 mb-0 flex flex-wrap items-baseline gap-x-3 gap-y-1 font-label text-sm text-label">
          <span>Now</span>
          <span className="text-ink">{profile.now.join(" · ")}</span>
        </p>
      )}
    </header>
  );
}
