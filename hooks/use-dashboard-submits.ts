"use client";

import { notify } from "@/lib/toast";
import { useCreateLinks } from "@/hooks/links";
import { useCreateExperiences } from "@/hooks/experiences";
import { useCreateProjects } from "@/hooks/projects";
import { useCreateSkills } from "@/hooks/skills";
import { useCreateBlogs } from "@/hooks/blogs";
import { useUpdateUserProfile } from "@/hooks/profile";
import { detectType, normalizeLinkUrl } from "@/lib/utils/links";
import { parseSkill } from "@/lib/utils/skills";
import { clearDashboardDraft } from "@/lib/cache/dashboard-drafts";
import {
  isBlankExperience,
  isBlankExternalBlog,
  isBlankInternalBlog,
  isBlankLink,
  isBlankProject,
  validateExperience,
  validateExternalBlog,
  validateInternalBlog,
  validateLink,
  validateProject,
} from "@/lib/utils/validate-dashboard";
import type { ProfileSchema } from "@/lib/schemas/profile";
import type { LinksSchema } from "@/lib/schemas/links";
import type { ExperienceSchema } from "@/lib/schemas/experience";
import type { ProjectsSchema } from "@/lib/schemas/projects";
import type { SkillsSchema } from "@/lib/schemas/skills";
import type { BlogsSchema } from "@/lib/schemas/blogs";
import type {
  SectionAutoSaveAction,
  SectionSubmitOptions,
} from "@/lib/types/dashboard";

type SubmitsProfile = {
  id?: string;
  username?: string | null;
  name?: string | null;
  tagline?: string | null;
  quote?: string | null;
  email?: string | null;
  bio?: string | null;
  avatar?: string | null;
  banner?: string | null;
  bookAcall?: string | null;
  themeId?: string | null;
  skills?: string[] | null;
} | null;

type SubmitsSession = {
  user?: { id?: string; name?: string | null } | null;
} | null;

function getErrorMessage(error: unknown, fallbackMessage: string) {
  return error instanceof Error ? error.message : fallbackMessage;
}

function getActionSuccessMessage(
  action: SectionAutoSaveAction | undefined,
  addedCount: number,
  messages: {
    addOne: string;
    addMany: (count: number) => string;
    edit: string;
    reorder: string;
  },
) {
  const kinds = new Set(action?.kinds ?? []);
  const didAdd = kinds.has("add") || addedCount > 0;

  if (didAdd) {
    return addedCount > 1 ? messages.addMany(addedCount) : messages.addOne;
  }
  if (kinds.has("edit")) return messages.edit;
  if (kinds.has("reorder")) return messages.reorder;

  return null;
}

function notifyActionError(
  action: SectionAutoSaveAction | undefined,
  message: string,
) {
  if (action?.toastId) {
    notify.save.error(message, { id: action.toastId });
  }
}

/**
 * All dashboard section submit handlers in one place so the dashboard page
 * stays focused on layout and navigation. `setIsSaving` is owned by the page
 * because the template picker shares it with these handlers.
 */
export function useDashboardSubmits({
  profile,
  session,
  setIsSaving,
  onTemplateApplied,
}: {
  profile: SubmitsProfile;
  session: SubmitsSession;
  setIsSaving: (saving: boolean) => void;
  onTemplateApplied?: () => void;
}) {
  const updateProfile = useUpdateUserProfile();
  const updateLinks = useCreateLinks();
  const createExperience = useCreateExperiences();
  const createProjects = useCreateProjects();
  const createSkills = useCreateSkills();
  const createBlogs = useCreateBlogs();

  const applyTemplate = async (templateId: string) => {
    if (!session?.user?.id || !profile?.username) {
      notify.save.error("Create your profile before choosing a template.");
      return;
    }

    setIsSaving(true);
    const toastId = notify.save.loading("Applying template");
    try {
      await updateProfile.mutateAsync({
        userId: session.user.id,
        name: profile.name || session.user.name || "",
        username: profile.username,
        tagline: profile.tagline || "",
        quote: profile.quote || "",
        email: profile.email || "",
        bio: profile.bio || "",
        avatar: profile.avatar,
        banner: profile.banner,
        bookAcall: profile.bookAcall || "",
        themeId: templateId,
      });
      notify.save.success("Template applied.", { id: toastId });
      onTemplateApplied?.();
    } catch (error) {
      notify.save.error(
        getErrorMessage(
          error,
          "Couldn't apply template. Try again.",
        ),
        { id: toastId },
      );
    } finally {
      setIsSaving(false);
    }
  };

  const onProfileSubmit = async (
    data: ProfileSchema,
    options: SectionSubmitOptions = {},
  ) => {
    const silent = Boolean(options.silent);
    if (!session?.user?.id) {
      if (!silent) notify.auth.error("Sign in to update your profile.");
      throw new Error("Sign in to update your profile.");
    }

    setIsSaving(true);
    const toastId = silent ? undefined : notify.save.loading("Saving profile");
    try {
      await updateProfile.mutateAsync({
        userId: session.user.id,
        name: data.name,
        username: data.username,
        tagline: data.tagline,
        quote: data?.quote,
        email: data.email,
        bio: data.bio,
        bookAcall: data.bookAcall,
      });
      if (!silent) notify.save.success("Profile saved.", { id: toastId });
    } catch (error) {
      if (!silent) {
        notify.save.error(
          getErrorMessage(
            error,
            "Couldn't save profile. Try again.",
          ),
          { id: toastId },
        );
      }
      throw error;
    } finally {
      setIsSaving(false);
    }
  };

  const onLinksSubmit = async (
    data: LinksSchema,
    options: SectionSubmitOptions = {},
  ) => {
    const silent = Boolean(options.silent);
    const action = options.action;
    if (!profile?.id) {
      const message = "Profile still loading. Try again.";
      if (!silent) notify.save.error(message);
      else notifyActionError(action, message);
      throw new Error(message);
    }

    setIsSaving(true);
    const toastId = silent ? undefined : notify.save.loading("Saving links");
    const formattedLinks = (data.links || [])
      .map((link) => {
        const normalizedUrl = normalizeLinkUrl(link.url || "");
        return {
          id: link.id,
          label: link.label?.trim() || "",
          url: normalizedUrl,
          type: detectType(normalizedUrl),
          isenable: link.isenable ?? true,
        };
      })
      .filter((link) => !isBlankLink(link));

    for (const link of formattedLinks) {
      const validation = validateLink(link);
      if (!validation.ok) {
        if (!silent) notify.save.error(validation.error, { id: toastId });
        else notifyActionError(action, validation.error);
        setIsSaving(false);
        throw new Error(validation.error);
      }
    }

    try {
      await updateLinks.mutateAsync({
        profileId: profile.id,
        links: formattedLinks,
      });
      clearDashboardDraft("links", profile.id);
      if (!silent) {
        notify.save.success("Links saved.", { id: toastId });
      } else {
        const addedCount = formattedLinks.filter((link) => !link.id).length;
        const message = getActionSuccessMessage(action, addedCount, {
          addOne: "Link added.",
          addMany: (count) => `${count} links added.`,
          edit: "Link updated.",
          reorder: "Order updated.",
        });
        if (message) {
          notify.save.success(message, { id: action?.toastId });
        }
      }
    } catch (error) {
      const message = getErrorMessage(error, "Couldn't save links. Try again.");
      if (!silent) {
        notify.save.error(message, { id: toastId });
      } else {
        notifyActionError(action, message);
      }
      throw error;
    } finally {
      setIsSaving(false);
    }
  };

  const onExperienceSubmit = async (
    data: ExperienceSchema,
    options: SectionSubmitOptions = {},
  ) => {
    const silent = Boolean(options.silent);
    const action = options.action;
    setIsSaving(true);

    if (!profile?.id) {
      const message = "Profile still loading. Try again.";
      if (!silent) notify.save.error(message);
      else notifyActionError(action, message);
      setIsSaving(false);
      throw new Error(message);
    }

    const toastId = silent ? undefined : notify.save.loading("Saving experience");

    const formattedExperience = (data.experiences || [])
      .map((experience) => ({
        id: experience.id,
        role: experience.role?.trim() || "",
        companyName: experience.companyName?.trim() || "",
        startdate: experience.startdate?.trim() || "",
        enddate: experience.enddate?.trim() || "",
        description: experience.description?.trim() || "",
        isenable: experience.isenable ?? true,
      }))
      .filter((experience) => !isBlankExperience(experience));

    for (const experience of formattedExperience) {
      const validation = validateExperience(experience);
      if (!validation.ok) {
        if (!silent) notify.save.error(validation.error, { id: toastId });
        else notifyActionError(action, validation.error);
        setIsSaving(false);
        throw new Error(validation.error);
      }
    }

    try {
      await createExperience.mutateAsync({
        profileId: profile.id,
        experiences: formattedExperience,
      });
      clearDashboardDraft("experience", profile.id);
      if (!silent) {
        notify.save.success("Experience saved.", { id: toastId });
      } else {
        const addedCount = formattedExperience.filter(
          (experience) => !experience.id,
        ).length;
        const message = getActionSuccessMessage(action, addedCount, {
          addOne: "Experience added.",
          addMany: (count) => `${count} experiences added.`,
          edit: "Experience updated.",
          reorder: "Order updated.",
        });
        if (message) {
          notify.save.success(message, { id: action?.toastId });
        }
      }
    } catch (error) {
      const message = getErrorMessage(
        error,
        "Couldn't save experience. Try again.",
      );
      if (!silent) {
        notify.save.error(message, { id: toastId });
      } else {
        notifyActionError(action, message);
      }
      throw error;
    } finally {
      setIsSaving(false);
    }
  };

  const onSubmitProjects = async (
    data: ProjectsSchema,
    options: SectionSubmitOptions = {},
  ) => {
    const silent = Boolean(options.silent);
    const action = options.action;
    setIsSaving(true);

    if (!profile?.id) {
      const message = "Profile still loading. Try again.";
      if (!silent) notify.save.error(message);
      else notifyActionError(action, message);
      setIsSaving(false);
      throw new Error(message);
    }

    const toastId = silent ? undefined : notify.save.loading("Saving projects");

    const formattedProjects = (data.projects || [])
      .map((project) => ({
        id: project.id,
        title: project.title?.trim() || "",
        description: project.description?.trim() || "",
        projectLink: project.projectLink?.trim() || "",
        githubLink: project.githubLink?.trim() || "",
        techstack:
          project.techstack
            ?.split(",")
            .map((item) => item.trim())
            .filter(Boolean) || [],
        enddate: project.enddate?.trim() || "",
        isenable: project.isenable ?? true,
      }))
      .filter((project) => !isBlankProject(project));

    for (const project of formattedProjects) {
      const validation = validateProject(project);
      if (!validation.ok) {
        if (!silent) notify.save.error(validation.error, { id: toastId });
        else notifyActionError(action, validation.error);
        setIsSaving(false);
        throw new Error(validation.error);
      }
    }

    try {
      await createProjects.mutateAsync({
        profileId: profile.id,
        projects: formattedProjects,
      });
      clearDashboardDraft("projects", profile.id);
      if (!silent) {
        notify.save.success("Projects saved.", { id: toastId });
      } else {
        const addedCount = formattedProjects.filter(
          (project) => !project.id,
        ).length;
        const message = getActionSuccessMessage(action, addedCount, {
          addOne: "Project added.",
          addMany: (count) => `${count} projects added.`,
          edit: "Project updated.",
          reorder: "Order updated.",
        });
        if (message) {
          notify.save.success(message, { id: action?.toastId });
        }
      }
    } catch (error) {
      const message = getErrorMessage(
        error,
        "Couldn't save projects. Try again.",
      );
      if (!silent) {
        notify.save.error(message, { id: toastId });
      } else {
        notifyActionError(action, message);
      }
      throw error;
    } finally {
      setIsSaving(false);
    }
  };

  const onSubmitSkills = async (
    data: SkillsSchema,
    options: SectionSubmitOptions = {},
  ) => {
    const silent = Boolean(options.silent);
    setIsSaving(true);

    if (!profile?.id) {
      if (!silent) notify.save.error("Profile still loading. Try again.");
      setIsSaving(false);
      throw new Error("Profile still loading. Try again.");
    }

    const formattedSkills = (data.skills || [])
      .map((skill) => ({
        value: skill.value?.trim() || "",
        isenable: skill.isenable ?? true,
      }))
      .filter((skill) => skill.value);

    const existingSkillValues = new Set(
      (profile.skills || [])
        .map((skill) => parseSkill(skill).value.trim().toLowerCase())
        .filter(Boolean),
    );
    const addedSkillCount = formattedSkills.filter(
      (skill) => !existingSkillValues.has(skill.value.toLowerCase()),
    ).length;

    const toastId = silent ? undefined : notify.save.loading("Saving skills");
    try {
      await createSkills.mutateAsync({
        userId: profile.id,
        skills: formattedSkills,
      });
      if (!silent) {
        notify.save.success("Skills saved.", { id: toastId });
      } else if (addedSkillCount > 0) {
        notify.save.success(
          addedSkillCount > 1
            ? `${addedSkillCount} skills added.`
            : "Skill added.",
        );
      }
    } catch (error) {
      if (!silent) {
        notify.save.error(
          getErrorMessage(
            error,
            "Couldn't save skills. Try again.",
          ),
          { id: toastId },
        );
      }
      throw error;
    } finally {
      setIsSaving(false);
    }
  };

  const onSubmitBlogs = async (
    data: BlogsSchema,
    type: "INTERNAL" | "EXTERNAL" = "EXTERNAL",
    options: SectionSubmitOptions = {},
  ) => {
    const silent = Boolean(options.silent);
    const action = options.action;
    if (!profile?.id) {
      const message = "Profile still loading. Try again.";
      if (!silent) notify.save.error(message);
      else notifyActionError(action, message);
      throw new Error(message);
    }

    setIsSaving(true);
    const isArticleSection = type === "INTERNAL";
    const toastId = silent
      ? undefined
      : notify.save.loading(isArticleSection ? "Saving articles" : "Saving blogs");
    const formattedBlogs = (data.blogs || [])
      .map((blog) => ({
        id: blog.id,
        type,
        title: blog.title?.trim() || "",
        description: blog.description?.trim() || "",
        blogLink: blog.blogLink?.trim() || "",
        content: type === "INTERNAL" ? (blog.content ?? "") : null,
        isPublished: blog.isPublished ?? false,
        isEnabled: blog.isEnabled ?? true,
        slug: blog.slug,
      }))
      .filter((blog) =>
        isArticleSection ? !isBlankInternalBlog(blog) : !isBlankExternalBlog(blog),
      );

    for (const blog of formattedBlogs) {
      const validation = isArticleSection
        ? validateInternalBlog(blog)
        : validateExternalBlog(blog);

      if (!validation.ok) {
        if (!silent) notify.save.error(validation.error, { id: toastId });
        else notifyActionError(action, validation.error);
        setIsSaving(false);
        throw new Error(validation.error);
      }
    }

    try {
      await createBlogs.mutateAsync({
        profileId: profile.id,
        type,
        blogs: formattedBlogs,
      });
      clearDashboardDraft(isArticleSection ? "articles" : "blogs", profile.id);
      if (!silent) {
        notify.save.success(isArticleSection ? "Articles saved." : "Blogs saved.", { id: toastId });
      } else {
        const addedCount = formattedBlogs.filter((blog) => !blog.id).length;
        const message = getActionSuccessMessage(action, addedCount, {
          addOne: isArticleSection ? "Article added." : "Blog added.",
          addMany: (count) =>
            isArticleSection
              ? `${count} articles added.`
              : `${count} blogs added.`,
          edit: isArticleSection ? "Article updated." : "Blog updated.",
          reorder: "Order updated.",
        });
        if (message) {
          notify.save.success(message, { id: action?.toastId });
        }
      }
    } catch (error) {
      const message = getErrorMessage(
        error,
        isArticleSection
          ? "Couldn't save articles. Try again."
          : "Couldn't save blogs. Try again.",
      );
      if (!silent) {
        notify.save.error(message, { id: toastId });
      } else {
        notifyActionError(action, message);
      }
      throw error;
    } finally {
      setIsSaving(false);
    }
  };

  return {
    applyTemplate,
    onProfileSubmit,
    onLinksSubmit,
    onExperienceSubmit,
    onSubmitProjects,
    onSubmitSkills,
    onSubmitBlogs,
  };
}
