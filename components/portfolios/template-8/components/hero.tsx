import { MapPin } from "lucide-react";
import type { ProfileData } from "../../shared/types";
import HydratedImage from "../../shared/hydrated-image";
import { cleanUrl, textValue } from "../../shared/utils";
import { CornerTicks, DiameterDimension, WidthDimension } from "./dimension";
import { initialsOf } from "./utils";

/**
 * Every element below is rendered unconditionally: the markup the server
 * sends is identical to the first client render even when `banner`/`avatar`
 * differ between the cached page snapshot and the payload the client
 * hydrates with. Only `HydratedImage` (null until mounted) ever looks at
 * them, so this hero can no longer trigger a React hydration mismatch.
 */
export default function Hero({
  profile,
  name,
  tagline,
  avatar,
}: {
  profile: ProfileData;
  name: string;
  tagline: string;
  avatar: string;
}) {
  const location = textValue(profile?.location);
  const banner = cleanUrl(profile?.banner);

  return (
    <>
      {/* Drafting strip: the frame's width, only where it really is 768px. */}
      <WidthDimension value="768" />

      {/* Tall enough that a typical 3:1 banner upload isn't cropped to a
          sliver: 768px column ÷ 240px ≈ 3.2:1 on desktop, ≈3.7:1 on mobile. */}
      <div className="group/banner relative h-[240px] overflow-hidden border-b border-[#e6e7e9] max-[620px]:h-[160px]">
        {/* Dot-grid placeholder: always in the HTML, sits under the image. */}
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              "radial-gradient(circle, #d2d4d8 1.15px, transparent 1.3px)",
            backgroundPosition: "18px 18px",
            backgroundSize: "10px 10px",
          }}
          aria-hidden="true"
        />
        <HydratedImage
          src={banner}
          alt={name ? `${name} banner` : "Banner"}
          fill
          unoptimized
          className="object-cover transition-transform duration-700 ease-out group-hover/banner:scale-[1.04]"
        />
        <CornerTicks />
      </div>

      <section
        className="grid min-h-[177px] grid-cols-[168px_minmax(0,1fr)] border-b border-[#e6e7e9] max-[620px]:min-h-0 max-[620px]:grid-cols-[112px_minmax(0,1fr)]"
        aria-labelledby="lf-t8-name"
      >
        <div className="flex items-center justify-center border-r border-[#e6e7e9] p-[22px] max-[620px]:p-4">
          <div className="relative">
            {/* Side dimension for the tile, tucked into the cell's padding. */}
            <DiameterDimension value="126" />
            <div
              className="group/avatar relative flex h-[126px] w-[126px] items-center justify-center overflow-hidden rounded-[13px] border border-[#dedfe3] bg-[#f7f8f8] text-[33px] tracking-[-0.08em] text-[#12232c] max-[620px]:h-20 max-[620px]:w-20 max-[620px]:rounded-[10px]"
              style={{
                backgroundImage:
                  "radial-gradient(circle, #d2d7d9 1px, transparent 1.15px)",
                backgroundSize: "7px 7px",
              }}
            >
              {/* Decorative: the real name is in the <h1> beside it. */}
              <span aria-hidden="true">{initialsOf(name)}</span>
              <HydratedImage
                src={avatar}
                alt={name}
                width={252}
                height={252}
                unoptimized
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover/avatar:scale-[1.05]"
              />
            </div>
          </div>
        </div>

        <div className="flex min-w-0 flex-col justify-center px-[26px] py-6 max-[620px]:p-[18px]">
          <h1
            id="lf-t8-name"
            className="font-sans-body m-0 text-[clamp(29px,4.5cqw,38px)] font-normal leading-[0.96] tracking-[-0.055em] text-[#22242a] break-words max-[620px]:text-[29px]"
          >
            {name}
          </h1>
          {tagline && (
            <p className="mt-2.5 text-[15px] leading-[1.45] text-[#858791] max-[620px]:mt-1.5 max-[620px]:text-[13px]">
              {tagline}
            </p>
          )}
          {location && (
            <p className="mt-[7px] inline-flex items-center gap-1.5 font-mono text-[11px] leading-[1.4] text-[#9a9ca4]">
              <MapPin size={12} strokeWidth={1.6} aria-hidden="true" />
              {location}
            </p>
          )}
        </div>
      </section>
    </>
  );
}
