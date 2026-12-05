interface IconProps {
  className?: string;
}

const baseProps = {
  fill: "none",
  stroke: "currentColor",
  strokeLinecap: "round" as const,
  "aria-hidden": true,
};

export function SearchIcon({ className = "h-7 w-7" }: IconProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      strokeWidth={3.6}
      className={className}
      {...baseProps}
    >
      <circle cx="13" cy="13" r="8.5" />
      <path d="M19.5 19.5L28 28" />
    </svg>
  );
}

export function MenuIcon({ className = "h-7 w-7" }: IconProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      strokeWidth={3.6}
      className={className}
      {...baseProps}
    >
      <path d="M3 7h26M3 16h26M3 25h26" />
    </svg>
  );
}

export function CloseIcon({ className = "h-7 w-7" }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      strokeWidth={2.2}
      className={className}
      {...baseProps}
      strokeLinecap="square"
    >
      <path d="M3 3l18 18M21 3L3 21" />
    </svg>
  );
}
