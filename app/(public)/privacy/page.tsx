import { LegalPage } from "@/components/sections/legal-page";
import { pageMetadata } from "@/lib/seo";

export const generateMetadata = () => pageMetadata({ title: "Privacy Policy", path: "/privacy" });

export default function Page() {
  return <LegalPage doc="privacy" title="Privacy Policy" />;
}
