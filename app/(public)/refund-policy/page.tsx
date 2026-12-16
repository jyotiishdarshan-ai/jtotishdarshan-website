import { LegalPage } from "@/components/sections/legal-page";
import { pageMetadata } from "@/lib/seo";

export const generateMetadata = () => pageMetadata({ title: "Refund Policy", path: "/refund-policy" });

export default function Page() {
  return <LegalPage doc="refund" title="Refund Policy" />;
}
