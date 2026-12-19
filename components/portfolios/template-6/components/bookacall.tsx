import { ArrowRight } from "lucide-react"
import HydratedImage from "../../shared/hydrated-image"
import Link from "next/link"
import { Divider } from "./utils"
import { shouldOpenInNewTab } from "../../shared/utils"

const BookACall = ({avatar, name, bookCallLink}:{avatar: string, name: string, bookCallLink: string}) => {
  return (
    <>
              {bookCallLink && (
            <>
              <Divider />
              <section>
                <Link
                  href={bookCallLink}
                  target={shouldOpenInNewTab(bookCallLink) ? "_blank" : undefined}
                  rel="noopener noreferrer"
                  className="flex items-center gap-4 rounded-2xl bg-[#1A3D2B] px-6 py-5 no-underline text-[#FDF6EC] transition-colors duration-150 hover:bg-[#C4622D]"
                >
                  {/* Fixed-size slot rendered unconditionally: both layers are
                      static markup — only HydratedImage (null until mounted)
                      reads avatar, so SSR HTML can't diverge from hydration. */}
                  <div className="relative block h-11.5 w-11.5 shrink-0 overflow-hidden rounded-[10px]">
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 block rounded-[10px] border-2 border-[rgba(253,246,236,0.2)]"
                    />
                    <HydratedImage
                      src={avatar}
                      alt={name || "Avatar"}
                      fill
                      unoptimized
                      className="rounded-[10px] border-2 border-[rgba(196,98,45,0.55)] object-cover"
                    />
                  </div>
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm font-bold text-[#FDF6EC]">
                      Let&apos;s talk
                    </span>
                    <span className="block mt-1 text-xs leading-[1.55] text-[rgba(253,246,236,0.62)]">
                      Book a slot to discuss a project or collaboration.
                    </span>
                  </span>
                  <ArrowRight size={16} strokeWidth={2} color="#FAE8DC" className="shrink-0" />
                </Link>
              </section>
            </>
          )}
    </>
  )
}

export default BookACall