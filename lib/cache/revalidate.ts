import { revalidateTag, revalidatePath } from "next/cache";
import { invalidateProfileMemoryCache, registerUsernameInFilter } from "./username-filter";
import { invalidatePortfolioLookup } from "./portfolio-lookup";

export function revalidateProfile(username?: string | null) {
  if (!username) return;
  try {
    invalidateProfileMemoryCache(username);
    invalidatePortfolioLookup(username);
    registerUsernameInFilter(username);
    revalidateTag(`profile-${username}`, "max");
    // Only purge this user's cached blog posts instead of a global "blog" tag.
    revalidateTag(`profile-${username}-blogs`, "max");
    revalidatePath(`/${username}`, "page");
  } catch (error) {
    console.error("Error revalidating profile:", error);
  }
}
