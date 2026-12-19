"use client";

import { MaskedHeading } from "@/components/ui/masked-heading";

/**
 * Giant footer wordmark. The glyphs are filled with a soft light-gray
 * gradient that dissolves into the footer surface at the bottom — no
 * entrance animation, no canvas.
 */
const FooterWordmark = () => {
  return (
    <MaskedHeading
      text="Lazyfolio"
      align="left"
      weight={800}
      tracking={0}
      lineHeight={0.85}
      // same sizing as the old clamp(80px, 18vw, 220px)
      textScale={0.18}
      minTextSize={80}
      maxTextSize={220}
      reveal="none"
      trigger="mount"
      parallax={0}
      drift={0}
      aria-hidden="true"
      className="mt-2 select-none"
      style={{
        fontFamily: "'DM Sans', 'Helvetica Neue', sans-serif",
        maxHeight: "0.70em",
        overflow: "hidden",
        paddingLeft: "0.03em",
      }}
    >
      <div
        className="block h-full w-full"
        style={{
          background:
            "linear-gradient(180deg," +
            " color-mix(in srgb, var(--lf-ink) 14%, var(--lf-surface)) 0%," +
            " color-mix(in srgb, var(--lf-ink) 12%, var(--lf-surface)) 50%," +
            " color-mix(in srgb, var(--lf-ink) 5%, var(--lf-surface)) 78%," +
            " var(--lf-surface) 100%)",
        }}
      />
    </MaskedHeading>
  );
};

export default FooterWordmark;
