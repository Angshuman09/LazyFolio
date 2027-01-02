import { useMutation, useQueryClient } from "@tanstack/react-query";
import { clearDashboardDraft } from "@/lib/cache/dashboard-drafts";
import { postJson } from "@/lib/utils/request";

export function useCreateSkills() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: unknown) =>
      postJson("/api/dashboard/skills", data, "Failed to update skills"),
    onSuccess: async (_result, variables) => {
      const profileId = (variables as { userId?: unknown } | undefined)?.userId;
      if (typeof profileId === "string") {
        // Clear the draft before the profile refetch so the form resets from
        // the saved server data instead of the stale draft.
        clearDashboardDraft("skills", profileId);
      }
      await queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
  });
}
