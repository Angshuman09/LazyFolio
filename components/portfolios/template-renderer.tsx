"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import type { Template1 as Template1Type } from "@/components/portfolios/template-1/template-1";
import { PortfolioSection } from "./shared/types";
import { getAvailableSections } from "./shared/sections";
import { PortfolioSectionProvider } from "./shared/context/portfolio-section-context";

const Template1 = dynamic(() =>
  import("@/components/portfolios/template-1/template-1").then((m) => m.Template1),
);
const Template2 = dynamic(() =>
  import("@/components/portfolios/template-2/template-2").then((m) => m.Template2),
);
const Template3 = dynamic(() =>
  import("./template-3/template-3").then((m) => m.Template3),
);
const Template4 = dynamic(() =>
  import("./template-4/template-4").then((m) => m.Template4),
);
const Template5 = dynamic(() =>
  import("./template-5/template-5").then((m) => m.Template5),
);
const Template6 = dynamic(() =>
  import("./template-6/template-6").then((m) => m.Template6),
);
const Template7 = dynamic(() =>
  import("./template-7/template-7").then((m) => m.Template7),
);
const Template8 = dynamic(() =>
  import("./template-8/template-8").then((m) => m.Template8),
);
const Template9 = dynamic(() =>
  import("./template-9/template-9").then((m) => m.Template9),
);
const Template10 = dynamic(() =>
  import("./template-10/template-10").then((m) => m.Template10),
);
const Template11 = dynamic(() =>
  import("./template-11/template-11").then((m) => m.Template11),
);

type Template1Props = Parameters<typeof Template1Type>[0];
type TemplateUser = Template1Props["user"];
type TemplateProfile = Template1Props["profile"] & {
  themeId?: string | null;
};

export type TemplateRendererProps = {
  slug?: { username?: string };
  user?: TemplateUser | null;
  profile?: TemplateProfile | null;
  section?: PortfolioSection;
  basePath?: string;
  isInteractive?: boolean;
  onSectionChange?: (section: PortfolioSection) => void;
};

export function TemplateRenderer({
  user,
  profile,
  section: controlledSection,
  basePath = "",
  isInteractive = false,
  onSectionChange,
}: TemplateRendererProps) {
  const [internalSection, setInternalSection] = useState<PortfolioSection>(controlledSection || "home");

  useEffect(() => {
    if (controlledSection) {
      setInternalSection(controlledSection);
    }
  }, [controlledSection]);

  const activeSection = controlledSection ?? internalSection;
  const availableSections = getAvailableSections(profile);

  const handleSectionChange = (newSection: PortfolioSection) => {
    setInternalSection(newSection);
    onSectionChange?.(newSection);
  };

  const renderTemplate = () => {
    const themeId = profile?.themeId || "1";
    const templateProps = {
      user: user ?? {},
      profile: profile ?? {},
      section: activeSection,
      basePath,
      onSectionChange: isInteractive ? handleSectionChange : undefined,
    };

    switch (themeId) {
      case "1":
        return <Template2 {...templateProps} />;
      case "2":
        return <Template1 {...templateProps} />;
      case "3":
        return <Template3 {...templateProps} />;
      case "4":
        return <Template4 {...templateProps} />;
      case "5":
        return <Template5 {...templateProps} />;
      case "6":
        return <Template6 {...templateProps} />;
      case "7":
        return <Template7 {...templateProps} />;
      case "8":
        return <Template8 {...templateProps} />;
      case "9":
        return <Template9 {...templateProps} />;
      case "10":
        return <Template10 {...templateProps} />;
      case "11":
        return <Template11 {...templateProps} />;
      default:
        return <Template1 {...templateProps} />;
    }
  };

  return (
    <PortfolioSectionProvider
      currentSection={activeSection}
      onSectionChange={isInteractive ? handleSectionChange : undefined}
      basePath={basePath}
      isInteractive={isInteractive}
      availableSections={availableSections}
    >
      <div className="w-full h-full">{renderTemplate()}</div>
    </PortfolioSectionProvider>
  );
}
