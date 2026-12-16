import type { Metadata, Viewport } from "next";
import { MotionProvider } from "@/components/shared/motion";
import { Toaster } from "@/components/ui/sonner";
import { getSettings } from "@/lib/data";
import { fontVariables } from "@/lib/fonts";
import { ogImageUrl, siteUrl } from "@/lib/seo";
import { themeCss } from "@/lib/theme";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const { seo, general } = await getSettings();
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: seo.title || general.siteName, template: `%s | ${general.siteName}` },
    description: seo.description,
    keywords: seo.keywords,
    icons: { icon: general.favicon?.url ?? "/images/icon.png", apple: general.favicon?.url ?? "/images/icon.png" },
    openGraph: { siteName: general.siteName, images: [ogImageUrl(seo.ogImage)], type: "website" },
  };
}

export async function generateViewport(): Promise<Viewport> {
  const { theme } = await getSettings();
  return { width: "device-width", initialScale: 1, themeColor: theme.background };
}

// Runs before first paint, so a saved dark theme never flashes light.
const themeScript = `try{if(localStorage.theme==="dark")document.documentElement.classList.add("dark")}catch{}`;

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { theme } = await getSettings();
  return (
    <html lang="en" className={`${fontVariables} antialiased`} suppressHydrationWarning>
      <head>
        <style dangerouslySetInnerHTML={{ __html: themeCss(theme) }} />
        {theme.darkMode && <script dangerouslySetInnerHTML={{ __html: themeScript }} />}
      </head>
      <body className="flex min-h-dvh flex-col">
        <MotionProvider>{children}</MotionProvider>
        <Toaster position="top-center" />
      </body>
    </html>
  );
}
