"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { handleSectionLinkClick } from "@/lib/utils/smooth-scroll";

type FooterNavLinkProps = {
  href: string;
  target?: string;
  className?: string;
  children: ReactNode;
};

export default function FooterNavLink({
  href,
  target,
  className,
  children,
}: FooterNavLinkProps) {
  const router = useRouter();
  return (
    <Link
      href={href}
      target={target}
      className={className}
      onClick={(e) => handleSectionLinkClick(e, href, router.push)}
    >
      {children}
    </Link>
  );
}
