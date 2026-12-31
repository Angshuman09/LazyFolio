import Link from "next/link";
import { getMainSiteUrl } from "@/lib/utils/public-url";

function LoupeSvg() {
  return (
    <svg
      viewBox="0 0 240 160"
      fill="none"
      role="img"
      aria-label="A magnifying loupe over a blank ruled sheet"
      className="w-60 h-auto"
    >
      {/* Ruled sheet */}
      <rect
        x="46"
        y="24"
        width="136"
        height="112"
        rx="10"
        fill="var(--lf-bg)"
        stroke="color-mix(in srgb, var(--lf-ink) 32%, var(--lf-bg))"
        strokeWidth="1.2"
      />
      <line x1="66" y1="50" x2="162" y2="50" stroke="color-mix(in srgb, var(--lf-ink) 14%, var(--lf-bg))" strokeWidth="1" />
      <line x1="66" y1="68" x2="162" y2="68" stroke="color-mix(in srgb, var(--lf-ink) 14%, var(--lf-bg))" strokeWidth="1" />
      <line x1="66" y1="86" x2="162" y2="86" stroke="color-mix(in srgb, var(--lf-ink) 14%, var(--lf-bg))" strokeWidth="1" />
      <line x1="66" y1="104" x2="162" y2="104" stroke="color-mix(in srgb, var(--lf-ink) 14%, var(--lf-bg))" strokeWidth="1" />
      <line x1="66" y1="122" x2="128" y2="122" stroke="color-mix(in srgb, var(--lf-ink) 14%, var(--lf-bg))" strokeWidth="1" />
      {/* Magnifying loupe */}
      <circle
        cx="132"
        cy="82"
        r="34"
        fill="var(--lf-bg)"
        fillOpacity="0.88"
        stroke="var(--lf-accent-text)"
        strokeWidth="1.5"
      />
      <circle
        cx="132"
        cy="82"
        r="27"
        stroke="color-mix(in srgb, var(--lf-ink) 22%, var(--lf-bg))"
        strokeWidth="1"
        strokeDasharray="3 3"
      />
      {/* Handle */}
      <line
        x1="156"
        y1="106"
        x2="188"
        y2="138"
        stroke="color-mix(in srgb, var(--lf-ink) 45%, var(--lf-bg))"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <line
        x1="156"
        y1="106"
        x2="188"
        y2="138"
        stroke="var(--lf-accent-text)"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function NotFound() {
  return (
    <main className="font-sans-body min-h-screen bg-(--lf-bg) text-(--lf-ink) flex items-center justify-center px-5 sm:px-8">
      <section className="max-w-xl mx-auto text-center flex flex-col items-center">
        <LoupeSvg />

        <p className="mt-8 mb-3 font-serif-display text-[4.5rem] sm:text-[6.5rem] leading-[0.9] font-normal tracking-tight text-(--lf-accent-text)">
          404
        </p>

        <h1 className="font-serif-display font-normal text-(--lf-ink) text-4xl sm:text-5xl leading-[1.1] mb-5">
          <span className="block">Nothing lives</span>
          <span className="block italic text-(--lf-accent-text)">
            at this address.
          </span>
        </h1>

        <p className="mx-auto max-w-md font-serif-display text-[0.98rem] sm:text-[1.05rem] leading-[1.7] text-balance text-(--lf-muted)">
          The link is broken or the page moved. Check the address, or head back
          home and start from there.
        </p>

        <div className="mt-9">
          <Link
            href={getMainSiteUrl()}
            className="group inline-flex h-12 items-center gap-2.5 rounded-full bg-(--lf-ink) pr-2.5 pl-6 text-[0.8125rem] font-semibold text-(--lf-bg) transition-opacity hover:opacity-85 lf-focus"
          >
            Back to home
            <span
              aria-hidden
              className="btn-arrow inline-flex size-7 items-center justify-center rounded-full bg-(--lf-bg) text-[12px] leading-none font-bold text-(--lf-ink)"
            >
              ↗
            </span>
          </Link>
        </div>
      </section>
    </main>
  );
}