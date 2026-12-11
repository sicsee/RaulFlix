import type { Metadata, Viewport } from "next";
import "./globals.css";
import { getLocale } from "@/lib/locale";
import { getDictionary } from "@/lib/i18n";
import { ToastProvider } from "@/components/toast-provider";

export const metadata: Metadata = {
  title: {
    default: "RaulFlix",
    template: "%s | RaulFlix",
  },
  description: "Tracker pessoal de filmes de Nicolas & Ester.",
  applicationName: "RaulFlix",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "RaulFlix",
  },
};

export const viewport: Viewport = {
  themeColor: "#0a0d12",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  const dict = getDictionary(locale);
  return (
    <html lang={locale}>
      <body className="min-h-screen bg-[#0a0d12] text-[#f3f1ec] antialiased">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}

