import {
  useWatch,
  type Control,
  type UseFieldArrayInsert,
  type UseFieldArrayRemove,
  type UseFormGetValues,
  type UseFormReset,
  type UseFormSetValue,
} from "react-hook-form";
import { useState } from "react";
import {
  Calendar,
  ExternalLink,
  Github,
  Loader2,
  Pencil,
  Trash2,
} from "lucide-react";
import { useDeleteProject } from "@/hooks/project";
import { ProjectsSchema } from "@/lib/schemas/projects";
import { writeDashboardDraft } from "@/lib/cache/dashboard-drafts";
import { notify } from "@/lib/toast";
import { Switch } from "@/components/ui/switch";
import { useUpdateVisibility } from "@/hooks/visibility";

export function ProjectCard({
  index,
  control,
  profileId,
  remove,
  insert,
  setValue,
  getValues,
  reset,
  onEdit,
}: {
  index: number;
  control: Control<ProjectsSchema>;
  profileId?: string;
  remove: UseFieldArrayRemove;
  insert: UseFieldArrayInsert<ProjectsSchema, "projects">;
  setValue: UseFormSetValue<ProjectsSchema>;
  getValues: UseFormGetValues<ProjectsSchema>;
  reset: UseFormReset<ProjectsSchema>;
  onEdit: (index: number) => void;
}) {
  const [deleting, setDeleting] = useState(false);
  const deleteProject = useDeleteProject();
  const updateVisibility = useUpdateVisibility();

  const values = useWatch({ control, name: `projects.${index}` });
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

  const updateProjectsDraft = (projects: ProjectsSchema["projects"]) => {
    if (profileId) {
      writeDashboardDraft("projects", profileId, { projects: projects || [] });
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
      notify.delete.error("Couldn't delete project. Try again.", {
        id: toastId,
      });
    } finally {
      setDeleting(false);
    }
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
      notify.save.success(
        isenable
          ? "Project shown on profile."
          : "Project hidden from profile.",
        { id: loadingToast },
      );
    } catch (error) {
      setValue(`projects.${index}.isenable`, previousValue, {
        shouldDirty: false,
      });
      console.error("Error updating project visibility:", error);
      notify.save.error("Couldn't update visibility. Try again.", {
        id: loadingToast,
      });
    }
  };

  const techList = normalizedValues.techstack
    ? normalizedValues.techstack
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
    : [];

  return (
    <div className="group flex items-start justify-between gap-3 border border-(--lf-border) rounded-2xl px-4 py-3.5 bg-(--lf-surface) mb-3 shadow-sm transition-all duration-200 hover:border-(--lf-accent) hover:shadow-md">
      <div className="flex items-start gap-3 min-w-0 flex-1">
        <div className="min-w-0 flex-1">
          <div className="text-[0.82rem] font-medium text-(--lf-ink) font-sans">
            {normalizedValues.title || (
              <span className="text-(--lf-muted) italic">Untitled Project</span>
            )}
          </div>
          {normalizedValues.description && (
            <div className="text-[0.78rem] text-(--lf-muted) mt-1.5 line-clamp-2 leading-relaxed font-sans">
              {normalizedValues.description}
            </div>
          )}
          <div className="flex items-center gap-2 mt-2.5 flex-wrap">
            {normalizedValues.githubLink && (
              <a
                href={normalizedValues.githubLink}
                target="_blank"
                rel="noopener noreferrer"
                className="group/link inline-flex items-center gap-1.5 text-[0.7rem] font-mono text-(--lf-ink) hover:text-(--lf-accent-text) bg-(--lf-bg) hover:bg-(--lf-accent-soft)/30 border border-(--lf-border) hover:border-(--lf-accent-text)/50 px-2.5 py-1 rounded-md transition-all duration-150"
                title={normalizedValues.githubLink}
              >
                <Github
                  size={11}
                  className="text-(--lf-accent-text) shrink-0 transition-transform group-hover/link:scale-110"
                />
                <span>GitHub</span>
              </a>
            )}
            {normalizedValues.projectLink && (
              <a
                href={normalizedValues.projectLink}
                target="_blank"
                rel="noopener noreferrer"
                className="group/link inline-flex items-center gap-1.5 text-[0.7rem] font-mono text-(--lf-ink) hover:text-(--lf-accent-text) bg-(--lf-bg) hover:bg-(--lf-accent-soft)/30 border border-(--lf-border) hover:border-(--lf-accent-text)/50 px-2.5 py-1 rounded-md transition-all duration-150"
                title={normalizedValues.projectLink}
              >
                <ExternalLink
                  size={11}
                  className="text-(--lf-accent-text) shrink-0 transition-transform group-hover/link:translate-x-0.5"
                />
                <span>Live</span>
              </a>
            )}
            {normalizedValues.enddate &&
              (() => {
                const d = new Date(normalizedValues.enddate);
                return !isNaN(d.getTime()) ? (
                  <span className="inline-flex items-center gap-1.5 text-[0.68rem] text-(--lf-muted) font-mono bg-(--lf-bg) px-2.5 py-1 rounded-md border border-(--lf-border)">
                    <Calendar
                      size={11}
                      className="text-(--lf-accent-text) shrink-0"
                    />
                    <span>
                      {d.toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                        timeZone: "UTC",
                      })}
                    </span>
                  </span>
                ) : null;
              })()}
            {techList.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {techList.slice(0, 4).map((t, i) => (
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
          disabled={deleting}
          className="inline-flex items-center justify-center w-7 h-7 rounded-full border border-transparent text-(--lf-muted) cursor-pointer hover:text-[#b91c1c] hover:bg-[#b91c1c]/5 hover:border-[#b91c1c]/15 dark:hover:text-[#f87171] dark:hover:bg-[#f87171]/8 dark:hover:border-[#f87171]/20 transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="Remove project"
        >
          {deleting ? (
            <Loader2 size={12} className="animate-spin" />
          ) : (
            <Trash2 size={12} />
          )}
        </button>
        <button
          type="button"
          onClick={() => onEdit(index)}
          disabled={deleting}
          className="inline-flex items-center gap-1 px-3 h-7 rounded-full border border-(--lf-border) bg-transparent text-(--lf-muted) text-[0.72rem] cursor-pointer hover:text-(--lf-ink) hover:border-(--lf-muted) transition-all duration-150 font-sans disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Pencil size={10} />
          Edit
        </button>
        <Switch
          checked={normalizedValues.isenable}
          onCheckedChange={handleVisibilityChange}
          disabled={
            deleting || updateVisibility.isPending || !normalizedValues.id
          }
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
