import {  type Control,
    type FieldArrayWithId,
    type FieldErrors,
    type UseFieldArrayRemove,
    type UseFieldArrayInsert,
    type UseFormGetValues,
    type UseFormRegister,
    type UseFormReset,
    type UseFormSetValue,
    useWatch,
    Controller
} from 'react-hook-form'
import { Trash2, Pencil, Check, Code2, Github, ExternalLink, Loader2, Calendar } from 'lucide-react'
import { useCreateProject, useDeleteProject } from "@/hooks/project";
import { hasFieldArrayErrors } from "@/lib/utils/skills";
import { toYMD } from "@/lib/utils/date";
import { useEffect, useState } from 'react';
import { ProjectsSchema } from '@/lib/schemas/projects';
import { ProfileProject } from '@/lib/types/projects';
import { writeDashboardDraft } from '@/lib/cache/dashboard-drafts';
import { notify } from "@/lib/toast";
import { Switch } from "@/components/ui/switch";
import { useUpdateVisibility } from "@/hooks/visibility";
import { DatePicker } from "@/components/ui/date-picker";

export function ProjectCard({
    field,
    index,
    control,
    register,
    errors,
    remove,
    insert,
    setValue,
    getValues,
    reset,
    profile,
    itemKey,
    onEditingChange,
  }: {
    field: FieldArrayWithId<ProjectsSchema, "projects", "projectfield">;
    index: number;
    control: Control<ProjectsSchema>;
    register: UseFormRegister<ProjectsSchema>;
    errors: FieldErrors<ProjectsSchema>;
    remove: UseFieldArrayRemove;
    insert: UseFieldArrayInsert<ProjectsSchema, "projects">;
    setValue: UseFormSetValue<ProjectsSchema>;
    getValues: UseFormGetValues<ProjectsSchema>;
    reset: UseFormReset<ProjectsSchema>;
    profile?: { id?: string; projects?: ProfileProject[] };
    itemKey?: string;
    onEditingChange?: (key: string, editing: boolean) => void;
  }) {
    const [isEditing, setIsEditing] = useState(
      () => !(field?.title || field?.projectLink || field?.githubLink),
    );

    useEffect(() => {
      if (itemKey) onEditingChange?.(itemKey, isEditing);
    }, [isEditing, itemKey, onEditingChange]);

    useEffect(() => {
      if (!itemKey) return;
      return () => onEditingChange?.(itemKey, false);
    }, [itemKey, onEditingChange]);
  
    const createProject = useCreateProject();
    const deleteProject = useDeleteProject();
  
    const [savedSnapshot, setSavedSnapshot] = useState<{
      id?: string;
      title: string;
      description: string;
      githubLink: string;
      projectLink: string;
      techstack: string;
      enddate: string;
      isenable: boolean;
    } | null>(() => {
      const profileProject = profile?.projects?.find((p) => p.id === field.id);
      const title = profileProject?.title || field.title || "";
      const description = profileProject?.description || field.description || "";
      const githubLink = profileProject?.githubLink || field.githubLink || "";
      const projectLink = profileProject?.projectLink || field.projectLink || "";
      const techstack = Array.isArray(profileProject?.techstack)
        ? profileProject.techstack.join(", ")
        : (field.techstack || "");
      const enddate = profileProject?.enddate ? String(profileProject.enddate) : (field.enddate || "");
      const isenable = profileProject?.isenable ?? field.isenable ?? true;

      if (!field.id && !title && !description && !githubLink && !projectLink && !techstack && !enddate) {
        return null;
      }

      return {
        id: field.id || undefined,
        title,
        description,
        githubLink,
        projectLink,
        techstack,
        enddate,
        isenable,
      };
    });
  
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const updateVisibility = useUpdateVisibility();
  
    const values = useWatch({ control, name: `projects.${index}` });
    const hasErrors = hasFieldArrayErrors(errors, "projects", index);

    // Sync savedSnapshot when profile updates (e.g. after global "Save Changes")
    useEffect(() => {
      const profileProject = profile?.projects?.find((p) => p.id === field.id);
      if (!profileProject || !field.id) return;
      setSavedSnapshot({
        id: profileProject.id || undefined,
        title: profileProject.title || "",
        description: profileProject.description || "",
        githubLink: profileProject.githubLink || "",
        projectLink: profileProject.projectLink || "",
        techstack: Array.isArray(profileProject.techstack)
          ? profileProject.techstack.join(", ")
          : "",
        enddate: toYMD(profileProject.enddate as string | Date | null | undefined),
        isenable: profileProject.isenable ?? true,
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [profile?.projects]);

    useEffect(() => {
      if (hasErrors) {
        setIsEditing(true);
      }
    }, [hasErrors]);
  
    const normalizedValues = {
      id: values?.id,
      title: values?.title || "",
      description: values?.description || "",
      githubLink: values?.githubLink || "",
      projectLink: values?.projectLink || "",
      techstack: values?.techstack || "",
      enddate: values?.enddate || "",
      isenable: values?.isenable ?? true,
    };
  
    const hasUnsavedChanges =
      !savedSnapshot ||
      normalizedValues.id !== savedSnapshot.id ||
      normalizedValues.title !== savedSnapshot.title ||
      normalizedValues.description !== savedSnapshot.description ||
      normalizedValues.githubLink !== savedSnapshot.githubLink ||
      normalizedValues.projectLink !== savedSnapshot.projectLink ||
      normalizedValues.techstack !== savedSnapshot.techstack ||
      normalizedValues.enddate !== savedSnapshot.enddate;
  
    const updateProjectsDraft = (projects: ProjectsSchema["projects"]) => {
      if (profile?.id) {
        writeDashboardDraft("projects", profile.id, { projects: projects || [] });
      }
    };
  
    const onSaveProject = async () => {
      if (!profile?.id) {
        notify.save.error("Profile still loading. Try again.");
        return;
      }
  
      if (!normalizedValues.title) {
        notify.save.error("Add a title before saving this project.");
        return;
      }
  
      setSaving(true);
      const toastId = notify.save.loading("Saving project");
      try {
        const payload = await createProject.mutateAsync({
          project: {
            id: normalizedValues.id || undefined,
            title: normalizedValues.title,
            description: normalizedValues.description,
            githubLink: normalizedValues.githubLink,
            projectLink: normalizedValues.projectLink,
            techstack: normalizedValues.techstack,
            enddate: normalizedValues.enddate,
            isenable: normalizedValues.isenable,
          },
          profileId: profile.id,
        });

        const savedProject = {
          id: payload?.data?.id || normalizedValues.id,
          title: payload?.data?.title || normalizedValues.title,
          description: payload?.data?.description || normalizedValues.description,
          githubLink: payload?.data?.githubLink || normalizedValues.githubLink,
          projectLink: payload?.data?.projectLink || normalizedValues.projectLink,
          techstack: Array.isArray(payload?.data?.techstack)
            ? payload.data.techstack.join(", ")
            : normalizedValues.techstack,
          enddate: toYMD(payload?.data?.enddate) || normalizedValues.enddate,
          isenable: payload?.data?.isenable ?? normalizedValues.isenable,
        };
  
        setValue(`projects.${index}.id`, savedProject.id, { shouldDirty: false });
        setValue(`projects.${index}.title`, savedProject.title, { shouldDirty: false });
        setValue(`projects.${index}.description`, savedProject.description, { shouldDirty: false });
        setValue(`projects.${index}.githubLink`, savedProject.githubLink, { shouldDirty: false });
        setValue(`projects.${index}.projectLink`, savedProject.projectLink, { shouldDirty: false });
        setValue(`projects.${index}.techstack`, savedProject.techstack, { shouldDirty: false });
        setValue(`projects.${index}.enddate`, savedProject.enddate, { shouldDirty: false });
        setValue(`projects.${index}.isenable`, savedProject.isenable, { shouldDirty: false });
  
        const currentProjects = getValues("projects") || [];
        updateProjectsDraft(
          currentProjects.map((p, i) =>
            i === index ? { ...p, ...savedProject } : p,
          ),
        );
        setSavedSnapshot(savedProject);
        setIsEditing(false);
        notify.save.success("Project saved.", { id: toastId });
      } catch (error) {
        console.error("Error saving project:", error);
        notify.save.error("Couldn't save project. Try again.", { id: toastId });
      } finally {
        setSaving(false);
      }
    };
  
    const onDeleteProject = async () => {
      const currentProjects = getValues("projects") || [];
      const deletedProject = currentProjects[index];
      const nextProjects = currentProjects.filter((_, i) => i !== index);
  
      if (!normalizedValues.id) {
        remove(index);
        updateProjectsDraft(nextProjects);
        reset({ projects: nextProjects }, { keepDirty: false });
        return;
      }
  
      remove(index);
      updateProjectsDraft(nextProjects);
      setDeleting(true);
      const toastId = notify.delete.loading("Deleting project");
      try {
        await deleteProject.mutateAsync(normalizedValues.id);
        reset({ projects: nextProjects }, { keepDirty: false });
        notify.delete.success("Project removed.", { id: toastId });
      } catch (error) {
        if (deletedProject) {
          insert(index, deletedProject);
          updateProjectsDraft(currentProjects);
        }
        console.error("Error deleting project:", error);
        notify.delete.error("Couldn't delete project. Try again.", { id: toastId });
      } finally {
        setDeleting(false);
      }
    };

    const onCancelEditing = () => {
      if (!savedSnapshot) {
        const currentProjects = getValues("projects") || [];
        const nextProjects = currentProjects.filter((_, i) => i !== index);
        updateProjectsDraft(nextProjects);
        remove(index);
        reset({ projects: nextProjects }, { keepDirty: false });
        return;
      }
  
      setValue(`projects.${index}.id`, savedSnapshot.id, { shouldDirty: false });
      setValue(`projects.${index}.title`, savedSnapshot.title, { shouldDirty: false });
      setValue(`projects.${index}.description`, savedSnapshot.description, { shouldDirty: false });
      setValue(`projects.${index}.githubLink`, savedSnapshot.githubLink, { shouldDirty: false });
      setValue(`projects.${index}.projectLink`, savedSnapshot.projectLink, { shouldDirty: false });
      setValue(`projects.${index}.techstack`, savedSnapshot.techstack, { shouldDirty: false });
      setValue(`projects.${index}.enddate`, savedSnapshot.enddate, { shouldDirty: false });
      setValue(`projects.${index}.isenable`, savedSnapshot.isenable, { shouldDirty: false });
  
      const currentProjects = getValues("projects") || [];
      updateProjectsDraft(
        currentProjects.map((p, i) =>
          i === index ? { ...p, ...savedSnapshot } : p,
        ),
      );
      setIsEditing(false);
    };

    const onDoneEditing = () => {
      if (!normalizedValues.title) {
        notify.save.error("Add a title first.");
        return;
      }
  
      setValue(`projects.${index}.title`, normalizedValues.title, { shouldDirty: true });
      setValue(`projects.${index}.description`, normalizedValues.description, { shouldDirty: true });
      setValue(`projects.${index}.githubLink`, normalizedValues.githubLink, { shouldDirty: true });
      setValue(`projects.${index}.projectLink`, normalizedValues.projectLink, { shouldDirty: true });
      setValue(`projects.${index}.techstack`, normalizedValues.techstack, { shouldDirty: true });
      setValue(`projects.${index}.enddate`, normalizedValues.enddate, { shouldDirty: true });
      setSavedSnapshot(normalizedValues);
      setIsEditing(false);
    };

    const handleVisibilityChange = async (isenable: boolean) => {
      if (!normalizedValues.id) {
        notify.save.error("Save this project before changing visibility.");
        return;
      }

      const previousValue = normalizedValues.isenable;
      const loadingToast = notify.save.loading(
        isenable ? "Showing project" : "Hiding project",
      );
      setValue(`projects.${index}.isenable`, isenable, { shouldDirty: false });

      try {
        await updateVisibility.mutateAsync({
          target: "project",
          id: normalizedValues.id,
          isenable,
        });
        const currentProjects = getValues("projects") || [];
        updateProjectsDraft(
          currentProjects.map((project, projectIndex) =>
            projectIndex === index ? { ...project, isenable } : project,
          ),
        );
        setSavedSnapshot((snapshot) =>
          snapshot ? { ...snapshot, isenable } : snapshot,
        );
        notify.save.success(
          isenable ? "Project shown on profile." : "Project hidden from profile.",
          { id: loadingToast },
        );
      } catch (error) {
        setValue(`projects.${index}.isenable`, previousValue, { shouldDirty: false });
        console.error("Error updating project visibility:", error);
        notify.save.error("Couldn't update visibility. Try again.", { id: loadingToast });
      }
    };
  
    if (!isEditing) {
      const techList = values?.techstack
        ? String(values.techstack).split(",").map((t: string) => t.trim()).filter(Boolean)
        : [];
  
      return (
        <div className="group flex items-start justify-between gap-3 border border-(--lf-border) rounded-2xl px-4 py-3.5 bg-(--lf-surface) mb-3 shadow-sm transition-all duration-200 hover:border-(--lf-accent) hover:shadow-md">
          <div className="flex items-start gap-3 min-w-0 flex-1">
            <div className="min-w-0 flex-1">
              <div className="text-[0.82rem] font-medium text-(--lf-ink) font-sans">
                {values?.title || <span className="text-(--lf-muted) italic">Untitled Project</span>}
              </div>
              {values?.description && (
                <div className="text-[0.78rem] text-(--lf-muted) mt-1.5 line-clamp-2 leading-relaxed font-sans">
                  {values.description}
                </div>
              )}
              <div className="flex items-center gap-2 mt-2.5 flex-wrap">
                {values?.githubLink && (
                  <a
                    href={values.githubLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group/link inline-flex items-center gap-1.5 text-[0.7rem] font-mono text-(--lf-ink) hover:text-(--lf-accent-text) bg-(--lf-bg) hover:bg-(--lf-accent-soft)/30 border border-(--lf-border) hover:border-(--lf-accent-text)/50 px-2.5 py-1 rounded-md transition-all duration-150"
                    title={values.githubLink}
                  >
                    <Github size={11} className="text-(--lf-accent-text) shrink-0 transition-transform group-hover/link:scale-110" />
                    <span>GitHub</span>
                  </a>
                )}
                {values?.projectLink && (
                  <a
                    href={values.projectLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group/link inline-flex items-center gap-1.5 text-[0.7rem] font-mono text-(--lf-ink) hover:text-(--lf-accent-text) bg-(--lf-bg) hover:bg-(--lf-accent-soft)/30 border border-(--lf-border) hover:border-(--lf-accent-text)/50 px-2.5 py-1 rounded-md transition-all duration-150"
                    title={values.projectLink}
                  >
                    <ExternalLink size={11} className="text-(--lf-accent-text) shrink-0 transition-transform group-hover/link:translate-x-0.5" />
                    <span>Live</span>
                  </a>
                )}
                {values?.enddate && (() => {
                  const d = new Date(values.enddate);
                  return !isNaN(d.getTime()) ? (
                    <span className="inline-flex items-center gap-1.5 text-[0.68rem] text-(--lf-muted) font-mono bg-(--lf-bg) px-2.5 py-1 rounded-md border border-(--lf-border)">
                      <Calendar size={11} className="text-(--lf-accent-text) shrink-0" />
                      <span>{d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" })}</span>
                    </span>
                  ) : null;
                })()}
                {techList.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {techList.slice(0, 4).map((t: string, i: number) => (
                      <span
                        key={i}
                        className="inline-flex items-center px-2 py-0.5 rounded-md bg-(--lf-bg) text-(--lf-ink) border border-(--lf-border) text-[0.68rem] font-mono shadow-2xs"
                      >
                        {t}
                      </span>
                    ))}
                    {techList.length > 4 && (
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-(--lf-bg) text-(--lf-muted) border border-(--lf-border) text-[0.65rem]">
                        +{techList.length - 4}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onDeleteProject}
              disabled={deleting || saving}
              className="inline-flex items-center justify-center w-7 h-7 rounded-full border border-transparent text-(--lf-muted) cursor-pointer hover:text-[#b91c1c] hover:bg-[#b91c1c]/5 hover:border-[#b91c1c]/15 dark:hover:text-[#f87171] dark:hover:bg-[#f87171]/8 dark:hover:border-[#f87171]/20 transition-all duration-150"
              aria-label="Remove project"
            >
              {deleting ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} />}
            </button>
            <button
              type="button"
              onClick={() => {
                if (!savedSnapshot) {
                  setSavedSnapshot(normalizedValues);
                }
                setIsEditing(true);
              }}
              disabled={deleting || saving}
              className="inline-flex items-center gap-1 px-3 h-7 rounded-full border border-(--lf-border) bg-transparent text-(--lf-muted) text-[0.72rem] cursor-pointer hover:text-(--lf-ink) hover:border-(--lf-muted) transition-all duration-150 font-sans"
            >
              <Pencil size={10} />
              Edit
            </button>
            <Switch
              checked={normalizedValues.isenable}
              onCheckedChange={handleVisibilityChange}
              disabled={deleting || saving || updateVisibility.isPending || !normalizedValues.id}
              aria-label={
                normalizedValues.isenable
                  ? "Hide project from profile"
                  : "Show project on profile"
              }
            />
          </div>
        </div>
      );
    }
  
    return (
      <div className="border border-(--lf-border) rounded-2xl px-5 py-5 bg-(--lf-surface) mb-3 shadow-sm transition-all duration-200 hover:border-(--lf-accent) hover:shadow-md">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4.5 gap-y-3.5">
          <div className="flex flex-col gap-1.25 mb-1.5">
            <label className="text-[0.7rem] text-(--lf-muted) font-mono tracking-wider">
              Title
            </label>
            <input
              {...register(`projects.${index}.title`)}
              className="bg-(--lf-bg) border border-(--lf-border) rounded-lg px-3 py-2 text-(--lf-ink) text-[0.85rem] outline-none w-full font-sans transition-colors duration-150 focus:border-(--lf-accent-text)"
              placeholder="My latest project"
            />
            {errors.projects?.[index]?.title?.message && (
              <div className="text-[0.72rem] text-[#b91c1c]">
                {errors.projects[index]?.title?.message as string}
              </div>
            )}
          </div>
  
          <div className="flex flex-col gap-1.25 mb-1.5">
            <label className="text-[0.7rem] text-(--lf-muted) font-mono tracking-wider">
              GitHub link
            </label>
            <input
              {...register(`projects.${index}.githubLink`)}
              className="bg-(--lf-bg) border border-(--lf-border) rounded-lg px-3 py-2 text-(--lf-ink) text-[0.85rem] outline-none w-full font-sans transition-colors duration-150 focus:border-(--lf-accent-text)"
              placeholder="https://github.com/you/repo"
            />
            {errors.projects?.[index]?.githubLink?.message && (
              <div className="text-[0.72rem] text-[#b91c1c]">
                {errors.projects[index]?.githubLink?.message as string}
              </div>
            )}
          </div>
  
          <div className="flex flex-col gap-1.25 mb-1.5">
            <label className="text-[0.7rem] text-(--lf-muted) font-mono tracking-wider">
              Project link
            </label>
            <input
              {...register(`projects.${index}.projectLink`)}
              className="bg-(--lf-bg) border border-(--lf-border) rounded-lg px-3 py-2 text-(--lf-ink) text-[0.85rem] outline-none w-full font-sans transition-colors duration-150 focus:border-(--lf-accent-text)"
              placeholder="https://your-demo.com"
            />
            {errors.projects?.[index]?.projectLink?.message && (
              <div className="text-[0.72rem] text-[#b91c1c]">
                {errors.projects[index]?.projectLink?.message as string}
              </div>
            )}
          </div>
  
          <div className="flex flex-col gap-1.25 mb-1.5">
            <label className="text-[0.7rem] text-(--lf-muted) font-mono tracking-wider">
              End date
            </label>
            <Controller
              control={control}
              name={`projects.${index}.enddate`}
              render={({ field }) => (
                <DatePicker
                  value={field.value}
                  onChange={field.onChange}
                  placeholder="Pick project end date"
                />
              )}
            />
          </div>
  
          <div className="flex flex-col gap-1.25 sm:col-span-2 mb-1.5">
            <label className="text-[0.7rem] text-(--lf-muted) font-mono tracking-wider">
              Description
            </label>
            <textarea
              {...register(`projects.${index}.description`)}
              className="bg-(--lf-bg) border border-(--lf-border) rounded-lg px-3 py-2 text-(--lf-ink) text-[0.85rem] outline-none w-full font-sans transition-colors duration-150 focus:border-(--lf-accent-text) min-h-[90px] resize-vertical"
              placeholder="What does it do?"
            />
          </div>
  
          <div className="flex flex-col gap-1.25 sm:col-span-2">
            <label className="text-[0.7rem] text-(--lf-muted) font-mono tracking-wider">
              Tech stack (comma separated)
            </label>
            <input
              {...register(`projects.${index}.techstack`)}
              className="bg-(--lf-bg) border border-(--lf-border) rounded-lg px-3 py-2 text-(--lf-ink) text-[0.85rem] outline-none w-full font-sans transition-colors duration-150 focus:border-(--lf-accent-text)"
              placeholder="Next.js, Prisma, Tailwind"
            />
          </div>
        </div>
  
        <div className="flex items-center justify-end gap-4 mt-4">
          <button
            type="button"
            onClick={onCancelEditing}
            disabled={saving}
            className="inline-flex items-center gap-1.25 px-4.5 h-8 rounded-full bg-transparent border border-(--lf-border) text-(--lf-muted) text-[0.72rem] cursor-pointer hover:text-(--lf-ink) hover:border-(--lf-muted) transition-all duration-150"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onDoneEditing}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4.5 h-8 rounded-full bg-(--lf-ink) text-(--lf-bg) text-[0.72rem] font-semibold cursor-pointer hover:opacity-82 transition-opacity duration-150 font-sans border-none"
          >
            Done
          </button>
        </div>
      </div>
    );
  }
