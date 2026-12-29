/**
 * Giant footer wordmark. Pure CSS Server Component (no client JS, no rAF loop,
 * no permanent compositor layer). The glyphs are filled with a soft gradient
 * that dissolves into the footer surface at the bottom.
 */
const FooterWordmark = () => {
  return (
    <div
      aria-hidden="true"
      className="mt-2 select-none overflow-hidden text-left font-extrabold"
      style={{
        fontFamily: "var(--font-dm-sans), 'DM Sans', 'Helvetica Neue', sans-serif",
        fontSize: "clamp(80px, 18vw, 220px)",
        fontWeight: 800,
        letterSpacing: 0,
        lineHeight: 0.85,
        maxHeight: "0.70em",
        paddingLeft: "0.03em",
        backgroundImage:
          "linear-gradient(180deg," +
          " color-mix(in srgb, var(--lf-ink) 14%, var(--lf-surface)) 0%," +
          " color-mix(in srgb, var(--lf-ink) 12%, var(--lf-surface)) 50%," +
          " color-mix(in srgb, var(--lf-ink) 5%, var(--lf-surface)) 78%," +
          " var(--lf-surface) 100%)",
        WebkitBackgroundClip: "text",
        backgroundClip: "text",
        color: "transparent",
        WebkitTextFillColor: "transparent",
      }}
    >
      Lazyfolio
    </div>
  );
};

export default FooterWordmark;
