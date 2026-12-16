import { LegalPage } from "@/components/sections/legal-page";
import { pageMetadata } from "@/lib/seo";

export const generateMetadata = () => pageMetadata({ title: "Terms of Service", path: "/terms" });

export default function Page() {
  return <LegalPage doc="terms" title="Terms of Service" />;
}
