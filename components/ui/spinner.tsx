"use client";

import { motion, useReducedMotion } from "motion/react";

/**
 * Kobra-style morphing status badge: renders a smooth circular spinner in
 * `loading` state and morphs cleanly into a filled blue checkmark circle in
 * `done` state. Size is controlled via `--check-size` (default `16px`).
 */
export function StatusBadge({ state }: { state: "loading" | "done" }) {
  const reduceMotion = useReducedMotion();

  if (state === "loading") {
    return (
      <span
        aria-hidden="true"
        className="lf-toast-spinner inline-block rounded-full border-2 border-foreground/15 border-t-foreground/80"
        style={{
          width: "var(--check-size, 16px)",
          height: "var(--check-size, 16px)",
        }}
      />
    );
  }

  return (
    <motion.span
      aria-hidden="true"
      initial={reduceMotion ? false : { scale: 0.65, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", duration: 0.28, bounce: 0 }}
      className="inline-flex items-center justify-center rounded-full bg-[var(--info)] text-white"
      style={{
        width: "var(--check-size, 16px)",
        height: "var(--check-size, 16px)",
      }}
    >
      <svg
        viewBox="0 0 12 12"
        fill="none"
        className="size-[62%]"
      >
        <motion.path
          d="M2.5 6.2L4.9 8.6L9.5 3.6"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={reduceMotion ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1], delay: 0.04 }}
        />
      </svg>
    </motion.span>
  );
}
