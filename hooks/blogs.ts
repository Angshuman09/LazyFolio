import { useMutation, useQueryClient } from "@tanstack/react-query";
import { clearDashboardDraft } from "@/lib/cache/dashboard-drafts";


export function useCreateBlogs(){
    const queryClient = useQueryClient();

    const mutation = useMutation({
        mutationFn: async (data: unknown)=>{
            const response = await fetch('/api/dashboard/blogs',{
                method: "POST",
                 headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(data),
            });
            const payload = await response.json().catch(() => null);

            if(!response.ok) throw new Error(payload?.error || "Failed to update blogs");
            return payload;
        },
        onSuccess: async (_result, variables) => {
            const { profileId, type } = (variables ?? {}) as {
                profileId?: unknown;
                type?: unknown;
            };
            if (typeof profileId === "string") {
                // Clear the draft before the profile refetch so the form resets
                // from the saved server data instead of the stale draft.
                clearDashboardDraft(
                    type === "INTERNAL" ? "articles" : "blogs",
                    profileId,
                );
            }
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: ["profile"] }),
                queryClient.invalidateQueries({ queryKey: ["subscription"] }),
            ]);
        }
    });

    return mutation;
}
