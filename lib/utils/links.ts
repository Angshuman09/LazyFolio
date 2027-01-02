import { LinksSchema } from "@/lib/schemas/links";
import { readDashboardDraft } from "../cache/dashboard-drafts";
import { RefObject } from "react";
import { LinkType } from "@/db/enums";
import type { SectionSubmitOptions } from "@/lib/types/dashboard";

export type ProfileLink = {
  id?: string | null;
  label?: string | null;
  url?: string | null;
  isenable?: boolean | null;
};

export type LinksProfile = {
  id?: string;
  links?: ProfileLink[];
};

export type Props = {
  profile?: LinksProfile;
  formRef: RefObject<HTMLFormElement | null>;
  onSubmit: (data: LinksSchema, options?: SectionSubmitOptions) => void | Promise<void>;
};

export function linksFromProfile(links: ProfileLink[] = []): LinksSchema {
  return {
    links: links.map((link) => ({
      id: link.id || undefined,
      label: link.label || "",
      url: link.url || "",
      isenable: link.isenable ?? true,
    })),
  };
}

export function getInitialLinks(profile?: LinksProfile): LinksSchema {
  return (
    readDashboardDraft<LinksSchema>("links", profile?.id) ||
    linksFromProfile(profile?.links || [])
  );
}

export type QuickLinkPlatformKey =
  | "X"
  | "LINKEDIN"
  | "GITHUB"
  | "INSTAGRAM"
  | "CUSTOM";

export type QuickLinkPlatform = {
  key: QuickLinkPlatformKey;
  label: string;
  chipLabel: string;
  prefix: string;
  placeholder: string;
};

export const QUICK_LINK_PLATFORMS: readonly QuickLinkPlatform[] = [
  {
    key: "X",
    label: "X",
    chipLabel: "X",
    prefix: "https://x.com/",
    placeholder: "https://x.com/you",
  },
  {
    key: "LINKEDIN",
    label: "LinkedIn",
    chipLabel: "LinkedIn",
    prefix: "https://linkedin.com/in/",
    placeholder: "https://linkedin.com/in/you",
  },
  {
    key: "GITHUB",
    label: "GitHub",
    chipLabel: "GitHub",
    prefix: "https://github.com/",
    placeholder: "https://github.com/you",
  },
  {
    key: "INSTAGRAM",
    label: "Instagram",
    chipLabel: "Instagram",
    prefix: "https://instagram.com/",
    placeholder: "https://instagram.com/you",
  },
  {
    key: "CUSTOM",
    label: "",
    chipLabel: "Custom",
    prefix: "",
    placeholder: "https://yoursite.com",
  },
] as const;

export function getQuickPlatform(
  key?: QuickLinkPlatformKey | null,
): QuickLinkPlatform | undefined {
  if (!key) return undefined;
  return QUICK_LINK_PLATFORMS.find((platform) => platform.key === key);
}

export function isValidUrl(value?: string) {
  if (!value?.trim()) {
    return false;
  }

  const trimmed = value.trim();
  if (/\s/.test(trimmed)) {
    return false;
  }

  try {
    const url = new URL(trimmed);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return false;
    }

    const hostname = url.hostname.toLowerCase();
    if (!hostname) return false;
    if (hostname === "localhost") return true;

    const parts = hostname.split(".");
    return (
      parts.length >= 2 &&
      parts.every((part) => part.length > 0) &&
      parts[parts.length - 1].length >= 2
    );
  } catch {
    return false;
  }
}

export function detectType(url: string): LinkType {
  const trimmed = url.trim();
  if (!trimmed) return "CUSTOM";

  const candidate = /^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    const hostname = new URL(candidate).hostname.toLowerCase().replace(/^www\./, "");
    if (hostname === "github.com" || hostname.endsWith(".github.com")) {
      return "GITHUB";
    }
    if (hostname === "instagram.com" || hostname.endsWith(".instagram.com")) {
      return "INSTAGRAM";
    }
    if (
      hostname === "x.com" ||
      hostname.endsWith(".x.com") ||
      hostname === "twitter.com" ||
      hostname.endsWith(".twitter.com")
    ) {
      return "X";
    }
    if (
      hostname === "linkedin.com" ||
      hostname.endsWith(".linkedin.com") ||
      hostname === "lnkd.in"
    ) {
      return "LINKEDIN";
    }
  } catch {
    const lower = trimmed.toLowerCase();
    if (lower.includes("github.com")) return "GITHUB";
    if (lower.includes("instagram.com")) return "INSTAGRAM";
    if (lower.includes("x.com") || lower.includes("twitter.com")) return "X";
    if (lower.includes("linkedin.com")) return "LINKEDIN";
  }

  return "CUSTOM";
}

export function detectLinkPlatform(link?: {
  url?: string | null;
  label?: string | null;
}): QuickLinkPlatformKey | null {
  const url = link?.url?.trim() || "";
  const label = link?.label?.trim() || "";
  if (!url && !label) return null;

  if (url) {
    const typeFromUrl = detectType(url);
    if (typeFromUrl !== "CUSTOM") {
      return typeFromUrl;
    }
  }

  const lowerLabel = label.toLowerCase();
  if (lowerLabel === "x" || lowerLabel === "twitter") return "X";
  if (lowerLabel === "linkedin") return "LINKEDIN";
  if (lowerLabel === "github") return "GITHUB";
  if (lowerLabel === "instagram") return "INSTAGRAM";

  return "CUSTOM";
}

export function normalizeLinkUrl(
  rawValue: string,
  selectedPlatform?: QuickLinkPlatformKey | null,
): string {
  const trimmed = rawValue.trim();
  if (!trimmed) return "";

  const platform = getQuickPlatform(selectedPlatform);
  if (platform?.prefix && trimmed.toLowerCase().startsWith(platform.prefix)) {
    const rest = trimmed
      .slice(platform.prefix.length)
      .trim()
      .replace(/^@+/, "");
    return `${platform.prefix}${rest}`;
  }

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed.replace(/^https?:\/\//i, (match) => match.toLowerCase());
  }

  if (/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed)) {
    return trimmed;
  }

  if (platform?.prefix) {
    const looksLikeDomainOrUrl =
      /^www\./i.test(trimmed) ||
      /^(?:github\.com|x\.com|twitter\.com|linkedin\.com|lnkd\.in|instagram\.com)(?:\/|$)/i.test(
        trimmed,
      ) ||
      (trimmed.includes("/") && /^[^/\s]+\.[a-z]{2,}(?:\/|$)/i.test(trimmed)) ||
      /^[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|org|net|io|dev|co|me|app|ai|xyz|in)$/i.test(
        trimmed,
      );

    if (!looksLikeDomainOrUrl) {
      const handle = trimmed.replace(/^@+/, "").replace(/^\/+/, "");
      return `${platform.prefix}${handle}`;
    }
  }

  return `https://${trimmed}`;
}

export function getIncompletePlatformError(url: string): string | null {
  try {
    const parsed = new URL(url.trim());
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
    const path = parsed.pathname.replace(/\/+$/, "");

    if ((host === "x.com" || host === "twitter.com") && path === "") {
      return "Enter your X username or full URL.";
    }
    if (host === "github.com" && path === "") {
      return "Enter your GitHub username or full URL.";
    }
    if (host === "instagram.com" && path === "") {
      return "Enter your Instagram username or full URL.";
    }
    if (host === "linkedin.com" && (path === "" || path === "/in")) {
      return "Enter your LinkedIn username or full URL.";
    }
  } catch {
    return null;
  }

  return null;
}
