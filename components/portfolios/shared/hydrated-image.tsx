"use client";

import Image, { type ImageProps } from "next/image";
import { useEffect, useState } from "react";

type HydratedImageProps = Omit<ImageProps, "src"> & {
  /** Cleared/absent sources render nothing, exactly like a plain `src=""`. */
  src?: string | null;
};

/**
 * `next/image` that only mounts **after** hydration.
 *
 * Why this exists: the public portfolio pages are cached snapshots
 * (`revalidate = 60`, `use cache`, plus an in-memory profile cache), so the
 * HTML document in the browser can be rendered from a different snapshot —
 * or a different build — than the one the client hydrates with. A branch
 * like `banner ? <Image /> : <placeholder />` then makes React see two
 * different trees and throws "Hydration failed because the server rendered
 * HTML didn't match the client".
 *
 * Because this component returns `null` during SSR **and** during the very
 * first client render, the server HTML and the first client render are
 * byte-identical no matter which snapshot each side was rendered from — the
 * branch simply cannot participate in hydration. The image mounts one frame
 * later, which costs nothing visually: the placeholder underneath is on
 * screen until the image has decoded anyway.
 *
 * Keep the *container* of a `HydratedImage` free of data-dependent markup
 * (fixed size, same classes in both states) so no layout shift is introduced.
 */
export default function HydratedImage({
  src,
  alt,
  ...rest
}: HydratedImageProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // Mount gate, not derived state: the first client render has to match the
    // server HTML byte for byte, so we flip only after hydration is done.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  if (!mounted || !src) return null;

  return <Image src={src} alt={alt} {...rest} />;
}
