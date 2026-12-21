import type { Metadata, Viewport } from "next";
import { fontVariables } from "@/lib/fonts";
import { MotionProvider } from "@/components/motion/MotionProvider";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const description =
  "Posa subtítols en català als teus vídeos en un moment: transcripció automàtica, 15 estils animats i sense marca d'aigua.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Picalletra · Subtítols en català per als teus vídeos",
  description,
  applicationName: "Picalletra",
  keywords: ["subtítols", "català", "subtítols automàtics", "TikTok", "Reels", "Shorts", "creadors"],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "ca_ES",
    siteName: "Picalletra",
    title: "Picalletra · Subtítols en català que parlen com tu",
    description,
    url: "/",
  },
  twitter: { card: "summary_large_image", title: "Picalletra · Subtítols en català", description },
};

export const viewport: Viewport = {
  themeColor: "#FF4A1C",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ca" className={`${fontVariables} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
