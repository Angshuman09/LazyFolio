"use client";

import { useEffect } from "react";
import Link from "next/link";

function CallStackSvg() {
  return (
    <svg
      viewBox="0 0 240 168"
      fill="none"
      role="img"
      aria-label="A call stack with one frame lifted out"
      className="w-60 h-auto"
    >
      {/* Bottom frame */}
      <polygon
        points="120,104 204,126 120,148 36,126"
        fill="var(--lf-bg)"
        stroke="color-mix(in srgb, var(--lf-ink) 24%, var(--lf-bg))"
        strokeWidth="1.2"
      />
      {/* Second frame */}
      <polygon
        points="120,82 204,104 120,126 36,104"
        fill="var(--lf-bg)"
        stroke="color-mix(in srgb, var(--lf-ink) 32%, var(--lf-bg))"
        strokeWidth="1.2"
      />
      {/* Third frame */}
      <polygon
        points="120,60 204,82 120,104 36,82"
        fill="var(--lf-bg)"
        stroke="color-mix(in srgb, var(--lf-ink) 45%, var(--lf-bg))"
        strokeWidth="1.2"
      />
      {/* Ruled lines on third frame */}
      <line x1="88" y1="84" x2="150" y2="70" stroke="color-mix(in srgb, var(--lf-ink) 16%, var(--lf-bg))" strokeWidth="1" />
      <line x1="100" y1="90" x2="162" y2="76" stroke="color-mix(in srgb, var(--lf-ink) 12%, var(--lf-bg))" strokeWidth="1" />
      {/* Dashed guide connecting lifted frame */}
      <line x1="120" y1="60" x2="120" y2="44" stroke="var(--lf-accent-text)" strokeWidth="1" strokeDasharray="3 3" opacity="0.65" />
      {/* Lifted / broken frame */}
      <polygon
        points="120,18 204,40 120,62 36,40"
        fill="color-mix(in srgb, var(--lf-accent-text) 8%, var(--lf-bg))"
        stroke="var(--lf-accent-text)"
        strokeWidth="1.4"
      />
      <line x1="92" y1="40" x2="148" y2="30" stroke="var(--lf-accent-text)" strokeWidth="1.2" opacity="0.8" />
      <circle cx="158" cy="40" r="2.2" fill="var(--lf-accent-text)" />
    </svg>
  );
}

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="bg-(--lf-bg) min-h-screen w-full flex items-center justify-center px-5 sm:px-8">
      <section className="max-w-xl mx-auto text-center flex flex-col items-center">
        {/* A call stack with one frame lifted out: the page that threw */}
        <CallStackSvg />

        <h1 className="font-serif-display font-normal text-(--lf-ink) text-4xl sm:text-5xl leading-[1.1] mt-8 mb-5">
          <span className="block">Something broke</span>
          <span className="block italic text-(--lf-accent-text)">
            on our end.
          </span>
        </h1>

        <p className="mx-auto max-w-md font-serif-display text-[0.98rem] sm:text-[1.05rem] leading-[1.7] text-balance text-(--lf-muted)">
          The server hit an error while loading this page. Try again, or head
          back home if it keeps happening.
        </p>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={reset}
            className="group h-12 inline-flex items-center gap-2.5 rounded-full bg-(--lf-ink) text-(--lf-bg) text-[0.8125rem] font-semibold pl-6 pr-2.5 hover:opacity-85 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--lf-accent)"
          >
            Try again
            <span
              aria-hidden="true"
              className="w-7 h-7 bg-(--lf-bg) text-(--lf-ink) rounded-full inline-flex items-center justify-center text-[12px] font-bold leading-none"
            >
              ↻
            </span>
          </button>

          <Link
            href="/"
            className="h-12 inline-flex items-center rounded-full border border-(--lf-border) bg-(--lf-surface) text-(--lf-ink) text-[0.8125rem] font-semibold px-6 hover:border-(--lf-accent) whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--lf-accent)"
          >
            Go home
          </Link>
        </div>

        {error.digest && (
          <p className="mt-8 font-mono text-[0.72rem] text-(--lf-dimmed)">
            Error ID: {error.digest}
          </p>
        )}
      </section>
    </main>
  );
}