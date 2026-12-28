import type { MetadataRoute } from "next";
import { SITE_DESCRIPTION, SITE_ICON_URL, SITE_LOGO_URL, SITE_NAME } from "@/lib/seo";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_NAME,
    short_name: SITE_NAME,
    description: SITE_DESCRIPTION,
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#000000",
    icons: [
      {
        src: SITE_ICON_URL,
        sizes: "1024x1024",
        type: "image/webp",
      },
      {
        src: SITE_LOGO_URL,
        sizes: "1024x1024",
        type: "image/png",
      },
    ],
  };
}
