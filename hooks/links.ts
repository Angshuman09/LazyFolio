import { useMutation, useQueryClient } from "@tanstack/react-query";
import { clearDashboardDraft } from "@/lib/cache/dashboard-drafts";
import { postJson } from "@/lib/utils/request";

export function useCreateLinks() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (linkData: unknown) =>
      postJson("/api/dashboard/links", linkData, "Failed to update links"),
    onSuccess: async (_result, variables) => {
      const profileId = (variables as { profileId?: unknown } | undefined)
        ?.profileId;
      if (typeof profileId === "string") {
        // Clear the draft before the profile refetch so the form resets from
        // the saved server data (with its ids) instead of the stale draft.
        clearDashboardDraft("links", profileId);
      }
      await queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
  });
}
