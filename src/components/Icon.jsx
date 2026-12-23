// The interface's line icons: one 16px size, one 1.5 stroke, the colour of
// the text around them.
const PATHS = {
  left: "M13 8H3M7 4 3 8l4 4",
  right: "M3 8h10M9 4l4 4-4 4",
  close: "m4 4 8 8M12 4l-8 8",
  out: "M5 11l6-6M6 5h5v5",
};

export default function Icon({ name, className = "" }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`h-4 w-4 flex-none ${className}`}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
