import { CSSProperties } from "react";

export type DateLike = string | Date | null | undefined;

export type ProfileLink = {
  id?: string;
  type?: string | null;
  label?: string | null;
  name?: string | null;
  url?: string | null;
  href?: string | null;
};

export type ProfileExperience = {
  id?: string;
  companyName?: string | null;
  company?: string | null;
  role?: string | null;
  startdate?: DateLike;
  enddate?: DateLike;
  description?: string | null;
};

export type ProfileProject = {
  id?: string;
  title?: string | null;
  name?: string | null;
  description?: string | null;
  githubLink?: string | null;
  projectLink?: string | null;
  github?: string | null;
  demo?: string | null;
  live?: boolean | null;
  techstack?: string[] | null;
  tags?: string[] | null;
  enddate?: DateLike;
  status?: string | null;
};

export type ProfileBlog = {
  id?: string;
  type?: "INTERNAL" | "EXTERNAL" | null;
  title?: string | null;
  description?: string | null;
  blogLink?: string | null;
  url?: string | null;
  isPublished?: boolean | null;
  isEnabled?: boolean | null;
  createdAt?: DateLike;
  readTime?: string | null;
};

export type ProfileEducation = {
  id?: string;
  institution?: string | null;
  degree?: string | null;
  field?: string | null;
  startdate?: DateLike;
  enddate?: DateLike;
  year?: string | null;
  description?: string | null;
};

export type ProfileData = {
  id?: string | null;
  name?: string | null;
  avatar?: string | null;
  banner?: string | null;
  quote?: string | null;
  tagline?: string | null;
  headline?: string | null;
  bio?: string | null;
  email?: string | null;
  location?: string | null;
  resume?: string | null;
  bookAcall?: string | null;
  username?: string | null;
  links?: ProfileLink[] | null;
  experiences?: ProfileExperience[] | null;
  projects?: ProfileProject[] | null;
  skills?: string[] | null;
  blogs?: ProfileBlog[] | null;
  education?: ProfileEducation[] | null;
};

export type UserData = {
  name?: string | null;
  image?: string | null;
};

export type NormalizedLink = {
  id: string;
  label: string;
  href: string;
};

export type PortfolioExperience = {
  id: string;
  company?: string;
  companyUrl?: string;
  role?: string;
  period?: string;
  bullets: string[];
};

export type PortfolioEducation = {
  id: string;
  institution?: string;
  degree?: string;
  field?: string;
  period?: string;
  description?: string;
};

export type PortfolioProject = {
  id: string;
  name?: string;
  description?: string;
  tags: string[];
  github?: string;
  demo?: string;
  status?: string;
  date?: string;
  enddate?: string;
};

export type PortfolioBlog = {
  id: string;
  title?: string;
  description?: string;
  readTime?: string;
  url?: string;
};

export type StackItem = {
  name: string;
};

export type KnownLinkMetadata = {
  type?: string;
  label: string;
  domains: readonly string[];
  labels: readonly string[];
};

export type TemplateThemeConfig = {
  key: string;
  pageClass: string;
  pageStyle?: CSSProperties;
  containerClass: string;
  quoteClass: string;
  heroClass: string;
  heroMediaClass: string;
  bannerClass: string;
  bannerOverlayClass: string;
  avatarWithBannerClass: string;
  avatarSoloClass: string;
  nameClass: string;
  taglineClass: string;
  bioClass: string;
  quickLinksClass: string;
  quickLinkClass: string;
  quickCtaClass: string;
  dividerClass: string;
  sectionHeadingClass: string;
  sectionTitleClass: string;
  experienceListClass: string;
  experienceItemClass: string;
  companyClass: string;
  roleClass: string;
  periodClass: string;
  bulletClass: string;
  bulletMarkerClass: string;
  projectListClass: string;
  projectItemClass: string;
  projectInitialClass: string;
  projectInitialTextClass: string;
  projectNameClass: string;
  projectDescriptionClass: string;
  projectTagClass: string;
  projectActionClass: string;
  fallbackStatusClass: string;
  showMoreClass: string;
  blogListClass: string;
  blogItemClass: string;
  blogTitleClass: string;
  blogDescriptionClass: string;
  blogMetaClass: string;
  stackShellClass: string;
  stackFadeLeftClass: string;
  stackFadeRightClass: string;
  stackTrackClass: string;
  stackItemClass: string;
  stackTextClass: string;
  footerCtaClass: string;
  footerAvatarClass: string;
  footerCtaTitleClass: string;
  footerCtaTextClass: string;
  contactListClass: string;
  contactItemClass: string;
  contactIconClass: string;
  contactTextClass: string;
  footerClass: string;
  footerTextClass: string;
  footerBrandClass: string;
  iconSize?: number;
  iconStrokeWidth?: number;
  navActiveClass?: string;
  navInactiveClass?: string;
};

export type PortfolioSection = "home" | "experience" | "blogs" | "projects";

export type PortfolioTemplateProps = {
  user: UserData;
  profile: ProfileData;
  section?: PortfolioSection;
  basePath?: string;
  onSectionChange?: (section: PortfolioSection) => void;
};

export type ThemedPortfolioProps = PortfolioTemplateProps;

export type BlogArticleStyle = CSSProperties &
  Partial<Record<`--lf-article-${string}`, string>>;

export type BlogPageProfile = {
  name?: string | null;
  avatar?: string | null;
  username?: string | null;
};

export type BlogPageContent = {
  title?: string | null;
  /** Rendered article HTML (from tiptap JSON or markdown). */
  contentHtml: string;
  hasContent: boolean;
  formattedDate: string;
  wordCount: number;
};

export type BlogPageProps = {
  profile: BlogPageProfile;
  blog: BlogPageContent;
};
