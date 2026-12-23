import { toggle, useMusic } from "../lib/music";

// The sound switch, in both views. Our own speaker drawing.
export default function MusicToggle({ className = "" }) {
  const { on, status } = useMusic();
  const title = status === "error" ? "Music couldn't load" : on ? "Music on" : "Music off";
  return (
    <button
      type="button"
      data-music-toggle
      onClick={toggle}
      aria-pressed={on}
      aria-label="Music"
      title={title}
      className={`grid h-11 w-11 cursor-pointer place-items-center rounded-full text-ink transition-[color,transform] duration-150 ease-out hover:-translate-y-0.5 hover:text-accent ${className}`}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" fillOpacity="0.15" />
        {on ? (
          <>
            <path d="M15.5 9.2a4 4 0 0 1 0 5.6" />
            <path d="M18 6.8a7.4 7.4 0 0 1 0 10.4" />
          </>
        ) : (
          <path d="M16 9.5l5 5m0-5l-5 5" />
        )}
      </svg>
    </button>
  );
}
