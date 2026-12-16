import type { Metadata } from "next";
import { homeSections } from "@/components/sections/home-sections";
import { JsonLd } from "@/components/shared/json-ld";
import { getSettings } from "@/lib/data";
import { ogImageUrl, siteUrl } from "@/lib/seo";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function HomePage() {
  const { homepage, general, contact, seo } = await getSettings();
  return (
    <>
      {homepage.sections.filter((s) => s.visible).map((section, i) => {
        const Section = homeSections[section.type];
        return <Section key={`${section.type}-${i}`} section={section} />;
      })}
      <JsonLd
        data={{
          "@type": "Organization",
          name: general.siteName,
          alternateName: general.siteNameHindi || undefined,
          url: siteUrl(),
          description: seo.description,
          logo: general.logo?.url ?? `${siteUrl()}/images/icon.png`,
          image: ogImageUrl(seo.ogImage),
          email: contact.email || undefined,
          telephone: contact.phone || undefined,
          address: contact.address || undefined,
          sameAs: Object.values(contact.social).filter(Boolean),
        }}
      />
    </>
  );
}
