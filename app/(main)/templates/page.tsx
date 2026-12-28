import { Metadata } from "next";
import TemplatesView from "@/components/templates/templates-view";

export const metadata: Metadata = {
  title: "Portfolio Templates",
  description:
    "Browse free, modern developer portfolio templates on Lazyfolio. Pick a design, add your projects and writing, and launch your personal website in minutes.",
  alternates: {
    canonical: "/templates",
  },
  openGraph: {
    title: "Portfolio Templates | Lazyfolio",
    description:
      "Browse free, modern developer portfolio templates on Lazyfolio. Pick a design, add your projects and writing, and launch your personal website in minutes.",
    url: "/templates",
  },
};

export default function TemplatesPage() {
  return <TemplatesView />;
}