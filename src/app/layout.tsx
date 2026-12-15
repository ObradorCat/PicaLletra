import type { Metadata, Viewport } from "next";
import { fontVariables } from "@/lib/fonts";
import { MotionProvider } from "@/components/motion/MotionProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Picalletra · Subtítols en català",
  description:
    "Posa subtítols en català als teus vídeos en un moment. Sense marca d'aigua, editables i amb estil.",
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
