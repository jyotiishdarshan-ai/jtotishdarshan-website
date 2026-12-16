import { SiteShell } from "@/components/sections/site-shell";
import { NotFoundMessage } from "@/components/shared/not-found-message";

/** Addresses that match no page. Sections with their own layout have a not-found file without the shell. */
export default function NotFound() {
  return <SiteShell><NotFoundMessage /></SiteShell>;
}
