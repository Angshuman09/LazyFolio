const LINE = "#cbccd1";
const VALUE = "#9a9ca4";
const H_ARROW = "M.5 3.5 8.5.5v6Z";
const V_ARROW = "M3.5.5 6.5 8.5h-6Z";

function HorizontalArrow({ className = "" }: { className?: string }) {
  return (
    <svg
      width="9"
      height="7"
      viewBox="0 0 9 7"
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <path d={H_ARROW} />
    </svg>
  );
}

function VerticalArrow({ className = "" }: { className?: string }) {
  return (
    <svg
      width="7"
      height="9"
      viewBox="0 0 7 9"
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <path d={V_ARROW} />
    </svg>
  );
}

/**
 * Horizontal dimension strip: extension ticks at both ends of the frame,
 * arrowheads pointing outwards, value in the middle.
 *
 * Rendered above the banner, and only where the frame really is 768px wide
 * (the column switches to `calc(100% - 36px)` below 800px) so the number
 * never lies. Hidden below 49rem, same cut-off as the original.
 */
export function WidthDimension({ value }: { value: string }) {
  return (
    <div
      className="hidden select-none pt-2 min-[49rem]:block"
      style={{ color: LINE }}
      aria-hidden="true"
    >
      <div className="relative h-4">
        <span className="absolute inset-y-0 left-0 w-px bg-current" />
        <span className="absolute inset-y-0 right-0 w-px bg-current" />
        <div className="absolute inset-x-0 top-1/2 flex -translate-y-1/2 items-center px-px">
          <HorizontalArrow />
          <span className="h-px flex-1 bg-current" />
          <span
            className="px-1 font-mono text-[11px] leading-none tabular-nums"
            style={{ color: VALUE }}
          >
            {value}
          </span>
          <span className="h-px flex-1 bg-current" />
          <HorizontalArrow className="-scale-x-100" />
        </div>
      </div>
    </div>
  );
}

/**
 * Vertical dimension for the avatar tile: sits in the cell's left padding,
 * level with the tile, with two short extension ticks running underneath it.
 * The tile is painted after this element, so the ticks disappear behind it
 * exactly like a drafting overlay should.
 *
 * The value has to stay inside the ~21px of padding between the frame edge
 * and the tile, hence the 10px mono figure — hidden below 620px, where the
 * cell shrinks to 112px and there is no room at all.
 */
export function DiameterDimension({ value }: { value: string }) {
  return (
    <div
      className="pointer-events-none absolute inset-y-0 -left-[10px] flex -translate-x-1/2 flex-col items-center py-px select-none max-[620px]:hidden"
      style={{ color: LINE }}
      aria-hidden="true"
    >
      <VerticalArrow />
      <span className="w-px flex-1 bg-current" />
      <span
        className="py-1 font-mono text-[10px] leading-none tabular-nums"
        style={{ color: VALUE }}
      >
        {value}
      </span>
      <span className="w-px flex-1 bg-current" />
      <VerticalArrow className="-scale-y-100" />
      {/* Extension ticks: drawn from the dimension line towards the tile,
          the tile itself hides everything past its own edge. */}
      <span className="absolute top-0 left-1/2 h-px w-4 bg-current" />
      <span className="absolute bottom-0 left-1/2 h-px w-4 bg-current" />
    </div>
  );
}

/** Four hairline registration marks inset from the corners of the banner. */
export function CornerTicks({ inset = 10 }: { inset?: number }) {
  const corners = [
    "top-0 left-0 border-t border-l",
    "top-0 right-0 border-t border-r",
    "bottom-0 left-0 border-b border-l",
    "bottom-0 right-0 border-b border-r",
  ];

  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      {corners.map((corner) => (
        <span
          key={corner}
          className={`absolute h-3 w-3 border-white/70 ${corner}`}
          style={{ margin: inset }}
        />
      ))}
    </div>
  );
}
