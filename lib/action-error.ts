import { unstable_isUnrecognizedActionError } from "next/navigation";

/**
 * What to tell someone when a server action never ran.
 * proxy.ts sends requests without the right login to another page, where Next.js does not know the action, so that error usually means a lost login.
 */
export const actionError = (error: unknown) =>
  unstable_isUnrecognizedActionError(error)
    ? "Nothing was saved, because you are no longer logged in here. Keep this page open, log in again in another tab, then try again. If it still fails, reload this page."
    : "We could not reach the server. Check your connection and try again.";
